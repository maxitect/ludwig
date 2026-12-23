import { eq, sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { events, puzzles, visitors } from "@/db/schema";
import { upsertEventKinds } from "@/lib/data/analytics";
import {
  createFixtureSubtype,
  pgError,
  pgErrorCode,
  rolledBack,
  type Tx,
} from "./harness";

const INTEGRITY_VIOLATION = "23000";
const CHECK_VIOLATION = "23514";

async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await createFixtureSubtype(tx);
  const [puzzle] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "one", title: "One", difficulty: 1 })
    .returning({ id: puzzles.id });
  return puzzle.id;
}

const base = { signedIn: false, deviceType: "desktop" } as const;

describe("events_require_kind_columns", () => {
  it("accepts a landing with a source and no puzzle, and a puzzle event with a puzzle and no utm", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await setUp(tx);
        await tx
          .insert(events)
          .values({ ...base, kindKey: "landing", utmSource: "t255" });
        await tx
          .insert(events)
          .values({ ...base, kindKey: "puzzle_solved", puzzleId });
      }),
    ).toBeUndefined();
  });

  it("rejects a puzzle_solved without a puzzle_id", async () => {
    const error = await pgError(async (tx) => {
      await setUp(tx);
      await tx.insert(events).values({ ...base, kindKey: "puzzle_solved" });
    });
    expect(error?.code).toBe(INTEGRITY_VIOLATION);
    expect(error?.message).toMatch(/needs a puzzle_id/);
  });

  it("rejects a landing with a puzzle_id", async () => {
    const error = await pgError(async (tx) => {
      const puzzleId = await setUp(tx);
      await tx
        .insert(events)
        .values({ ...base, kindKey: "landing", utmSource: "a", puzzleId });
    });
    expect(error?.code).toBe(INTEGRITY_VIOLATION);
    expect(error?.message).toMatch(/takes no puzzle_id/);
  });

  it("stores a printed event with a puzzle and rejects one without", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await setUp(tx);
        await tx.insert(events).values({ ...base, kindKey: "printed", puzzleId });
      }),
    ).toBeUndefined();
    const error = await pgError(async (tx) => {
      await setUp(tx);
      await tx.insert(events).values({ ...base, kindKey: "printed" });
    });
    expect(error?.code).toBe(INTEGRITY_VIOLATION);
    expect(error?.message).toMatch(/needs a puzzle_id/);
  });

  it("rejects a landing without a source and a puzzle event with utm fields", async () => {
    expect(
      (
        await pgError(async (tx) => {
          await setUp(tx);
          await tx.insert(events).values({ ...base, kindKey: "landing" });
        })
      )?.message,
    ).toMatch(/needs a utm_source/);
    expect(
      (
        await pgError(async (tx) => {
          const puzzleId = await setUp(tx);
          await tx.insert(events).values({
            ...base,
            kindKey: "hint_used",
            puzzleId,
            utmCampaign: "x",
          });
        })
      )?.message,
    ).toMatch(/takes no utm fields/);
  });

  it("rejects a country that is not two capital letters", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        await setUp(tx);
        await tx.insert(events).values({
          ...base,
          kindKey: "landing",
          utmSource: "a",
          country: "gb",
        });
      }),
    ).toBe(CHECK_VIOLATION);
  });
});

describe("journey kinds", () => {
  const visitorRow = async (tx: Tx) => {
    const id = crypto.randomUUID();
    await tx.insert(visitors).values({ id });
    return id;
  };

  it("reads each kind's rules from the lookup row", async () => {
    const rows = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      return tx.execute(sql`select key, takes_path, takes_visitor, takes_referrer from event_kinds where key in ('entry', 'page_step') order by key`);
    });
    expect(rows.rows).toEqual([
      { key: "entry", takes_path: true, takes_visitor: true, takes_referrer: true },
      { key: "page_step", takes_path: true, takes_visitor: true, takes_referrer: false },
    ]);
  });

  it("accepts an entry with a referrer host and a page step, each with a visitor and a path", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        await upsertEventKinds(tx);
        const visitorId = await visitorRow(tx);
        await tx.insert(events).values([
          { ...base, kindKey: "entry", visitorId, path: "/puzzles", referrerHost: "www.example.org" },
          { ...base, kindKey: "entry", visitorId, path: "/" },
          { ...base, kindKey: "page_step", visitorId, path: "/about" },
        ]);
      }),
    ).toBeUndefined();
  });

  it("rejects either kind without a visitor", async () => {
    for (const kindKey of ["entry", "page_step"] as const) {
      const error = await pgError(async (tx) => {
        await upsertEventKinds(tx);
        await tx.insert(events).values({ ...base, kindKey, path: "/about" });
      });
      expect(error?.code).toBe(INTEGRITY_VIOLATION);
      expect(error?.message).toMatch(/needs a visitor_id/);
    }
  });

  it("rejects a missing path, a query or hash in it, and a referrer host with a slash", async () => {
    const insert = (row: Partial<typeof events.$inferInsert>) =>
      pgError(async (tx) => {
        await upsertEventKinds(tx);
        const visitorId = await visitorRow(tx);
        await tx.insert(events).values({ ...base, kindKey: "entry", visitorId, path: "/about", ...row });
      });
    expect((await insert({ path: null }))?.message).toMatch(/needs a path/);
    expect((await insert({ path: "/about?x=1" }))?.code).toBe(CHECK_VIOLATION);
    expect((await insert({ path: "/about#top" }))?.code).toBe(CHECK_VIOLATION);
    expect((await insert({ path: "about" }))?.code).toBe(CHECK_VIOLATION);
    expect((await insert({ referrerHost: "example.org/page" }))?.code).toBe(CHECK_VIOLATION);
  });

  it("rejects a path or referrer on a play event, a referrer on a page step, and a utm source on an entry", async () => {
    expect(
      (
        await pgError(async (tx) => {
          const puzzleId = await setUp(tx);
          await tx.insert(events).values({ ...base, kindKey: "puzzle_started", puzzleId, path: "/about" });
        })
      )?.message,
    ).toMatch(/takes no path/);
    expect(
      (
        await pgError(async (tx) => {
          await upsertEventKinds(tx);
          const visitorId = await visitorRow(tx);
          await tx.insert(events).values({ ...base, kindKey: "page_step", visitorId, path: "/", referrerHost: "a.org" });
        })
      )?.message,
    ).toMatch(/takes no referrer_host/);
    expect(
      (
        await pgError(async (tx) => {
          await upsertEventKinds(tx);
          const visitorId = await visitorRow(tx);
          await tx.insert(events).values({ ...base, kindKey: "entry", visitorId, path: "/", utmSource: "a" });
        })
      )?.message,
    ).toMatch(/takes no utm fields/);
  });

  it("deletes a visitor's entries and page steps with the visitor, and nulls its landing", async () => {
    const rows = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      const visitorId = await visitorRow(tx);
      await tx.insert(events).values([
        { ...base, kindKey: "entry", visitorId, path: "/" },
        { ...base, kindKey: "page_step", visitorId, path: "/about" },
        { ...base, kindKey: "landing", visitorId, utmSource: "a" },
      ]);
      await tx.delete(visitors).where(eq(visitors.id, visitorId));
      return tx.select({ kind: events.kindKey, visitorId: events.visitorId }).from(events);
    });
    expect(rows).toEqual([{ kind: "landing", visitorId: null }]);
  });
});

describe("events.visitor_id", () => {
  it("is set to null when the visitor is deleted, and the event stays", async () => {
    const result = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      const [visitor] = await tx
        .insert(visitors)
        .values({ id: crypto.randomUUID() })
        .returning({ id: visitors.id });
      await tx.insert(events).values({
        ...base,
        kindKey: "landing",
        utmSource: "a",
        visitorId: visitor.id,
      });
      await tx.delete(visitors).where(eq(visitors.id, visitor.id));
      return tx.select({ visitorId: events.visitorId }).from(events);
    });
    expect(result).toEqual([{ visitorId: null }]);
  });
});

describe("the installed app's kinds (T309)", () => {
  const kinds = ["install_offered", "install_prompted", "installed", "app_opened"] as const;

  it.each(kinds)("stores %s with no column of its own, in either display mode", async (kindKey) => {
    expect(
      await pgErrorCode(async (tx) => {
        await setUp(tx);
        await tx.insert(events).values([
          { ...base, kindKey },
          { ...base, kindKey, standalone: true },
        ]);
      }),
    ).toBeUndefined();
  });

  it.each(kinds)("rejects %s with a puzzle, a tag, a path or a referrer", async (kindKey) => {
    for (const [extra, message] of [
      [{ puzzle: true }, /takes no puzzle_id/],
      [{ utmSource: "a" }, /takes no utm fields/],
      [{ path: "/about" }, /takes no path/],
      [{ referrerHost: "example.org" }, /takes no referrer_host/],
    ] as const) {
      const error = await pgError(async (tx) => {
        const puzzleId = await setUp(tx);
        const column = "puzzle" in extra ? { puzzleId } : extra;
        await tx.insert(events).values({ ...base, kindKey, ...column });
      });
      expect(error?.code).toBe(INTEGRITY_VIOLATION);
      expect(error?.message).toMatch(message);
    }
  });
});
