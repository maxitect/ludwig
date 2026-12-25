import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { NOTICE_VERSION } from "@/config/analytics";
import {
  consentRecords,
  dailyEventCounts,
  events,
  puzzles,
  visitors,
} from "@/db/schema";
import {
  createFixtureSubtype,
  rolledBack,
  type Tx,
} from "@/db/integrity/harness";
import {
  forgetVisitor,
  grantConsent,
  recordEvent,
  recordJourney,
  rollUpDay,
  runAnalyticsRetention,
  upsertEventKinds,
  withdrawConsent,
} from "./analytics";
import { countsCte } from "./admin-window";

async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await createFixtureSubtype(tx);
  const [puzzle] = await tx
    .insert(puzzles)
    .values({
      typeKey: "fx",
      slug: "one",
      title: "One",
      difficulty: 1,
      publishedAt: new Date("2020-01-01"),
    })
    .returning({ id: puzzles.id });
  return puzzle.id;
}

const base = { signedIn: false, deviceType: "desktop" } as const;
const daysAgo = (days: number) => sql`now() - ${days} * interval '1 day'`;

describe("recordEvent", () => {
  it("stores nothing for an unpublished or unknown puzzle", async () => {
    const stored = await rolledBack(async (tx) => {
      await setUp(tx);
      return recordEvent(
        {
          ...base,
          kindKey: "puzzle_started",
          puzzleId: crypto.randomUUID(),
          visitorId: null,
        },
        tx,
      );
    });
    expect(stored).toBe(false);
  });

  it("stores once an event sent again under the same id", async () => {
    const rows = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      const event = { ...base, id: crypto.randomUUID(), kindKey: "puzzle_started", puzzleId, visitorId: null };
      expect(await recordEvent(event, tx)).toBe(true);
      expect(await recordEvent(event, tx)).toBe(true);
      return tx.select({ id: events.id }).from(events).where(eq(events.id, event.id));
    });
    expect(rows).toHaveLength(1);
  });

  it("stores a visitor id that has no row as null", async () => {
    const rows = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      await recordEvent(
        {
          ...base,
          kindKey: "puzzle_started",
          puzzleId,
          visitorId: crypto.randomUUID(),
        },
        tx,
      );
      return tx.select({ visitorId: events.visitorId }).from(events);
    });
    expect(rows).toEqual([{ visitorId: null }]);
  });

  it("stores an id without consent to the current notice as null, and keeps it with", async () => {
    const result = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      const [bare, older, current] = [0, 1, 2].map(() => crypto.randomUUID());
      await tx.insert(visitors).values({ id: bare });
      await grantConsent(older, NOTICE_VERSION - 1, tx);
      await grantConsent(current, NOTICE_VERSION, tx);
      for (const visitorId of [bare, older, current]) {
        await recordEvent({ ...base, kindKey: "app_opened", puzzleId: null, visitorId }, tx);
        await recordEvent({ ...base, kindKey: "puzzle_solved", puzzleId, visitorId }, tx);
      }
      const stored = await tx.select({ visitorId: events.visitorId }).from(events);
      const journey = [{ kindKey: "entry" as const, path: "/", referrerHost: null, occurredAt: new Date() }];
      return {
        current,
        ids: stored.map(({ visitorId }) => visitorId),
        olderJourney: await recordJourney(older, journey, base, tx),
      };
    });
    expect(result.ids.filter((id) => id !== null)).toEqual([result.current, result.current]);
    expect(result.ids).toHaveLength(6);
    expect(result.olderJourney).toBe(false);
  });
});

describe("consent", () => {
  it("grant adds the visitor and a record; withdraw deletes the visitor, nulls its events and keeps the records", async () => {
    const result = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      const visitorId = crypto.randomUUID();
      await grantConsent(visitorId, NOTICE_VERSION, tx);
      await recordEvent(
        { ...base, kindKey: "puzzle_solved", puzzleId, visitorId },
        tx,
      );
      await withdrawConsent(visitorId, NOTICE_VERSION, tx);
      return {
        visitors: await tx.select().from(visitors),
        events: await tx.select({ visitorId: events.visitorId }).from(events),
        records: await tx
          .select({ decision: consentRecords.decision })
          .from(consentRecords)
          .orderBy(consentRecords.recordedAt, consentRecords.decision),
      };
    });
    expect(result.visitors).toEqual([]);
    expect(result.events).toEqual([{ visitorId: null }]);
    expect(result.records.map((r) => r.decision).sort()).toEqual([
      "granted",
      "withdrawn",
    ]);
  });

  it("a later grant restarts the visitor's 13 months, as it restarts the cookie's", async () => {
    const kept = await rolledBack(async (tx) => {
      await setUp(tx);
      const visitorId = crypto.randomUUID();
      await tx.insert(visitors).values({
        id: visitorId,
        consentedAt: sql`now() - interval '13 months 1 day'`,
      });
      await grantConsent(visitorId, NOTICE_VERSION, tx);
      await runAnalyticsRetention(tx);
      return tx.select({ id: visitors.id }).from(visitors);
    });
    expect(kept).toHaveLength(1);
  });

  it("forget deletes the visitor's events, records and row but not another visitor's", async () => {
    const result = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      const mine = crypto.randomUUID();
      const other = crypto.randomUUID();
      for (const visitorId of [mine, other]) {
        await grantConsent(visitorId, NOTICE_VERSION, tx);
        await recordEvent(
          { ...base, kindKey: "puzzle_solved", puzzleId, visitorId },
          tx,
        );
      }
      await forgetVisitor(mine, tx);
      return {
        mine: await tx.select().from(events).where(eq(events.visitorId, mine)),
        records: await tx
          .select()
          .from(consentRecords)
          .where(eq(consentRecords.visitorId, mine)),
        otherEvents: await tx
          .select()
          .from(events)
          .where(eq(events.visitorId, other)),
      };
    });
    expect(result.mine).toEqual([]);
    expect(result.records).toEqual([]);
    expect(result.otherEvents).toHaveLength(1);
  });
});

describe("runAnalyticsRetention", () => {
  it("rolls up the installed app's events apart from the browser's", async () => {
    const rollup = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      await tx.delete(dailyEventCounts);
      const event = { ...base, kindKey: "puzzle_solved", puzzleId, occurredAt: daysAgo(1) };
      await tx.insert(events).values([event, { ...event, standalone: true }, { ...event, standalone: true }]);
      await runAnalyticsRetention(tx);
      return tx
        .select({ standalone: dailyEventCounts.standalone, events: dailyEventCounts.events })
        .from(dailyEventCounts)
        .orderBy(dailyEventCounts.standalone);
    });
    expect(rollup).toEqual([
      { standalone: false, events: 1 },
      { standalone: true, events: 2 },
    ]);
  });

  it("rolls up yesterday and the never-rolled day it is about to delete, keeps a 400-day-old event, deletes 13-month-old visitors and records and nulls their events, and keeps the rest", async () => {
    const result = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      const [old, fresh] = [crypto.randomUUID(), crypto.randomUUID()];
      await tx.insert(visitors).values([
        { id: old, consentedAt: sql`now() - interval '13 months 1 day'` },
        { id: fresh, consentedAt: sql`now() - interval '1 month'` },
      ]);
      await tx.insert(consentRecords).values([
        {
          visitorId: old,
          noticeVersion: 1,
          decision: "granted",
          recordedAt: sql`now() - interval '13 months 1 day'`,
        },
        { visitorId: fresh, noticeVersion: 1, decision: "granted" },
      ]);
      await tx.insert(events).values([
        {
          ...base,
          kindKey: "puzzle_started",
          puzzleId,
          occurredAt: daysAgo(400),
        },
        {
          ...base,
          kindKey: "puzzle_started",
          puzzleId,
          visitorId: old,
          occurredAt: daysAgo(1),
        },
        {
          ...base,
          kindKey: "puzzle_started",
          puzzleId,
          visitorId: fresh,
          occurredAt: daysAgo(1),
        },
        { ...base, kindKey: "puzzle_solved", puzzleId, occurredAt: daysAgo(1) },
      ]);
      const summary = await runAnalyticsRetention(tx);
      return {
        summary,
        events: await tx
          .select({ visitorId: events.visitorId })
          .from(events)
          .orderBy(events.occurredAt),
        visitors: await tx.select({ id: visitors.id }).from(visitors),
        records: await tx.select({ id: consentRecords.id }).from(consentRecords),
        rollup: await tx
          .select({
            kind: dailyEventCounts.kindKey,
            typeKey: dailyEventCounts.typeKey,
            consented: dailyEventCounts.consented,
            events: dailyEventCounts.events,
          })
          .from(dailyEventCounts)
          .orderBy(dailyEventCounts.kindKey, dailyEventCounts.consented),
        fresh,
      };
    });
    expect(result.summary).toMatchObject({
      visitorsDeleted: 1,
      recordsDeleted: 1,
    });
    expect(result.events).toHaveLength(4);
    expect(result.events.filter(({ visitorId }) => visitorId !== null)).toEqual([
      { visitorId: result.fresh },
    ]);
    expect(result.visitors).toEqual([{ id: result.fresh }]);
    expect(result.records).toHaveLength(1);
    expect(result.rollup).toEqual([
      { kind: "puzzle_solved", typeKey: "fx", consented: false, events: 1 },
      { kind: "puzzle_started", typeKey: "fx", consented: false, events: 1 },
      { kind: "puzzle_started", typeKey: "fx", consented: true, events: 2 },
    ]);
  });

  it("rolls up an earlier complete day a missed run left out, and never today", async () => {
    const rollup = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      await tx.insert(events).values([
        { ...base, kindKey: "puzzle_solved", puzzleId, occurredAt: daysAgo(3) },
        { ...base, kindKey: "puzzle_solved", puzzleId, occurredAt: sql`now()` },
      ]);
      await runAnalyticsRetention(tx);
      return tx
        .select({
          day: dailyEventCounts.day,
          today: sql<boolean>`${dailyEventCounts.day} = (now() at time zone 'Europe/London')::date`,
          events: dailyEventCounts.events,
        })
        .from(dailyEventCounts);
    });
    expect(rollup).toHaveLength(1);
    expect(rollup[0]).toMatchObject({ today: false, events: 1 });
  });

  it("is safe to run twice", async () => {
    const rollup = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      await tx.insert(events).values({
        ...base,
        kindKey: "puzzle_solved",
        puzzleId,
        occurredAt: daysAgo(1),
      });
      await runAnalyticsRetention(tx);
      await runAnalyticsRetention(tx);
      return tx.select({ events: dailyEventCounts.events }).from(dailyEventCounts);
    });
    expect(rollup).toEqual([{ events: 1 }]);
  });
});

describe("journey rows and the visitor's rights", () => {
  const journey = (offset: number) => [
    { kindKey: "entry" as const, path: "/", referrerHost: null, occurredAt: new Date(Date.now() - offset) },
    { kindKey: "page_step" as const, path: "/about", referrerHost: null, occurredAt: new Date(Date.now() - offset + 1000) },
  ];
  const count = (tx: Tx, visitorId: string) =>
    tx.select().from(events).where(eq(events.visitorId, visitorId));

  it("stores nothing for a visitor with no row", async () => {
    const stored = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      return recordJourney(crypto.randomUUID(), journey(5000), base, tx);
    });
    expect(stored).toBe(false);
  });

  it("is deleted by withdrawal, by Forget me and by the 13-month expiry, and another visitor's is kept", async () => {
    const result = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      const [withdrawn, forgotten, expired, kept] = [0, 1, 2, 3].map(() => crypto.randomUUID());
      for (const id of [withdrawn, forgotten, kept]) {
        await grantConsent(id, NOTICE_VERSION, tx);
      }
      await tx.insert(visitors).values({ id: expired, consentedAt: sql`now() - interval '13 months 1 day'` });
      await tx.insert(consentRecords).values({ visitorId: expired, noticeVersion: NOTICE_VERSION, decision: "granted" });
      for (const id of [withdrawn, forgotten, expired, kept]) {
        expect(await recordJourney(id, journey(5000), base, tx)).toBe(true);
      }
      await withdrawConsent(withdrawn, NOTICE_VERSION, tx);
      await forgetVisitor(forgotten, tx);
      await runAnalyticsRetention(tx);
      return {
        withdrawn: await count(tx, withdrawn),
        forgotten: await count(tx, forgotten),
        expired: await count(tx, expired),
        kept: (await count(tx, kept)).length,
        all: (await tx.select().from(events)).length,
      };
    });
    expect(result).toEqual({ withdrawn: [], forgotten: [], expired: [], kept: 2, all: 2 });
  });

  it("is left out of the rollup, and a day with only journey rows is not left waiting for one", async () => {
    const result = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      await tx.execute(sql`delete from daily_event_counts`);
      const id = crypto.randomUUID();
      await grantConsent(id, NOTICE_VERSION, tx);
      await tx.insert(events).values(
        journey(0).map((row) => ({ ...row, ...base, visitorId: id, occurredAt: sql`now() - interval '2 days'` })),
      );
      await runAnalyticsRetention(tx);
      return tx.select().from(dailyEventCounts);
    });
    expect(result).toEqual([]);
  });
});

describe("the rollup against the raw rows", () => {
  it("counts each event once, on its London day, across a midnight boundary and the clocks going forward", async () => {
    const counted = await rolledBack(async (tx) => {
      const puzzleId = await setUp(tx);
      await tx.delete(dailyEventCounts);
      const started = (at: string) => ({ ...base, kindKey: "puzzle_started", puzzleId, occurredAt: new Date(at) });
      // London moves to BST at 01:00 on 29 March 2026, so that day ends at 23:00 UTC.
      await tx.insert(events).values(
        [
          "2026-03-28T23:59:59.999Z",
          "2026-03-29T00:00:00Z",
          "2026-03-29T22:59:59.999Z",
          "2026-03-29T23:00:00Z",
        ].map(started),
      );
      const read = async () => {
        const { rows } = await tx.execute<{ day: string; events: number }>(sql`
          with ${countsCte({ start: "2026-03-28", today: "2026-03-30" })}
          select day::text as "day", sum(events)::integer as "events" from counts group by 1 order by 1
        `);
        return rows;
      };
      const raw = await read();
      await rollUpDay("2026-03-28", tx);
      await rollUpDay("2026-03-29", tx);
      return { raw, rolled: await read() };
    });
    expect(counted.raw).toEqual([
      { day: "2026-03-28", events: 1 },
      { day: "2026-03-29", events: 2 },
      { day: "2026-03-30", events: 1 },
    ]);
    expect(counted.rolled).toEqual(counted.raw);
  });
});
