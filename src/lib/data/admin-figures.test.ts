import { describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import {
  dailyEventCounts,
  events,
  puzzles,
  user,
  visitors,
} from "@/db/schema";
import {
  createFixtureSubtype,
  rolledBack,
  type Tx,
} from "@/db/integrity/harness";
import { rollUpDay, upsertEventKinds } from "./analytics";

vi.mock("./user", () => ({ requireAdmin: async () => ({ id: "admin" }) }));

const {
  getAdminAudience,
  getAdminDaily,
  getAdminFunnel,
  getAdminTiles,
  getAdminTopPuzzles,
  getAdminTypes,
} = await import("./admin");

/** 12:00 on 10 March 2026 in London (GMT): the window of 7 days is 4 to 10 March. */
const NOW = new Date("2026-03-10T12:00:00Z");
const at = (day: string, time: string) => new Date(`${day}T${time}:00Z`);

const V = "11111111-1111-4111-8111-111111111111";
const W = "22222222-2222-4222-8222-222222222222";

/**
 * 5 March has a rollup only (its raw rows are gone), 8 March has both, 9 March has raw rows only (a missed run),
 * and today has raw rows only. 20 February has a rollup and is outside the window.
 */
async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await createFixtureSubtype(tx);
  const [{ id: puzzleId }] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "one", title: "One", difficulty: 1 })
    .returning({ id: puzzles.id });
  await tx.insert(visitors).values([{ id: V }, { id: W }]);
  const base = { signedIn: false, deviceType: "desktop", country: "GB" } as const;
  const play = (
    kindKey: "puzzle_started" | "puzzle_solved" | "hint_used" | "shared" | "printed",
    occurredAt: Date,
    extra: Partial<typeof events.$inferInsert> = {},
  ) => ({ ...base, kindKey, occurredAt, puzzleId, ...extra });
  const landing = (
    occurredAt: Date,
    visitorId: string | null,
    utmCampaign: string | null,
  ) => ({
    ...base,
    kindKey: "landing" as const,
    occurredAt,
    visitorId,
    utmSource: "print",
    utmMedium: "go",
    utmCampaign,
  });
  await tx.insert(events).values([
    play("puzzle_started", at("2026-03-08", "09:00")),
    play("puzzle_started", at("2026-03-08", "09:30"), { signedIn: true }),
    landing(at("2026-03-08", "10:00"), V, null),
    landing(at("2026-03-08", "10:05"), null, null),
    play("puzzle_started", at("2026-03-08", "11:00"), {
      visitorId: V,
      deviceType: "mobile",
      country: "US",
    }),
    play("puzzle_solved", at("2026-03-08", "12:00"), { visitorId: V }),
    landing(at("2026-03-09", "08:00"), W, "spring"),
    play("puzzle_started", at("2026-03-09", "09:00")),
    play("puzzle_solved", at("2026-03-09", "09:30")),
    play("puzzle_started", at("2026-03-10", "10:00"), {
      visitorId: W,
      deviceType: "mobile",
      country: "US",
    }),
    play("hint_used", at("2026-03-10", "10:30")),
    play("shared", at("2026-03-10", "11:00")),
    play("printed", at("2026-03-10", "11:30")),
  ]);
  await rollUpDay("2026-03-08", tx);
  await tx.insert(dailyEventCounts).values([
    {
      day: "2026-03-05",
      kindKey: "puzzle_started",
      typeKey: "fx",
      country: "GB",
      consented: false,
      signedIn: false,
      events: 3,
    },
    {
      day: "2026-02-20",
      kindKey: "puzzle_started",
      typeKey: "fx",
      country: "GB",
      consented: false,
      signedIn: false,
      events: 5,
    },
  ]);
  const account = { name: "A", emailVerified: false };
  await tx.insert(user).values([
    { ...account, email: "in@t262.test", createdAt: new Date("2026-03-09T09:00:00Z") },
    { ...account, email: "out@t262.test", createdAt: new Date("2026-02-01T09:00:00Z") },
  ]);
}

const figures = <T>(read: (tx: Tx) => Promise<T>) =>
  rolledBack(async (tx) => {
    await setUp(tx);
    return read(tx);
  });

describe("admin figures", () => {
  it("tiles count each event once across the rollup, a missed day and today", async () => {
    const tiles = await figures((tx) => getAdminTiles("7", NOW, tx));
    expect(tiles).toEqual({
      starts: 8,
      solves: 2,
      hints: 1,
      shares: 1,
      prints: 1,
      consentedPlay: 3,
      play: 10,
      newAccounts: 1,
    });
  });

  it("a longer range reaches the earlier rollup day", async () => {
    const tiles = await figures((tx) => getAdminTiles("30", NOW, tx));
    expect(tiles.starts).toBe(13);
  });

  it("per day fills days with no events", async () => {
    const { bucket, points } = await figures((tx) => getAdminDaily("7", NOW, tx));
    expect(bucket).toBe("day");
    expect(points).toEqual([
      { day: "2026-03-04", starts: 0, solves: 0 },
      { day: "2026-03-05", starts: 3, solves: 0 },
      { day: "2026-03-06", starts: 0, solves: 0 },
      { day: "2026-03-07", starts: 0, solves: 0 },
      { day: "2026-03-08", starts: 3, solves: 1 },
      { day: "2026-03-09", starts: 1, solves: 1 },
      { day: "2026-03-10", starts: 1, solves: 0 },
    ]);
  });

  it("per type splits signed out from signed in", async () => {
    const types = await figures((tx) => getAdminTypes("7", NOW, tx));
    expect(types).toEqual([
      {
        key: "fx",
        name: "fx",
        signedInStarts: 1,
        signedInSolves: 0,
        signedOutStarts: 7,
        signedOutSolves: 2,
        shares: 1,
      },
    ]);
  });

  it("per type counts shares beside solves, and a type with solves and no shares reads zero", async () => {
    const types = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      await tx.execute(sql`delete from daily_event_counts`);
      await createFixtureSubtype(tx);
      const puzzleOf = async (typeKey: "fx" | "other") => {
        const [{ id }] = await tx
          .insert(puzzles)
          .values({ typeKey, slug: typeKey, title: typeKey, difficulty: 1 })
          .returning({ id: puzzles.id });
        return id;
      };
      const [fx, other] = [await puzzleOf("fx"), await puzzleOf("other")];
      const event = (
        kindKey: "puzzle_solved" | "shared",
        puzzleId: string,
        time: string,
        signedIn = false,
      ) => ({
        kindKey,
        puzzleId,
        signedIn,
        deviceType: "desktop" as const,
        occurredAt: at("2026-03-10", time),
      });
      await tx.insert(events).values([
        event("puzzle_solved", fx, "09:00"),
        event("puzzle_solved", fx, "09:10", true),
        event("puzzle_solved", fx, "09:20"),
        event("shared", fx, "09:30"),
        event("shared", fx, "09:40", true),
        event("puzzle_solved", other, "10:00"),
      ]);
      return getAdminTypes("7", NOW, tx);
    });
    expect(
      types.map(({ key, signedInSolves, signedOutSolves, shares }) => ({
        key,
        solves: signedInSolves + signedOutSolves,
        shares,
      })),
    ).toEqual([
      { key: "fx", solves: 3, shares: 2 },
      { key: "other", solves: 1, shares: 0 },
    ]);
  });

  it("most played reads the raw events of the range", async () => {
    const rows = await figures((tx) => getAdminTopPuzzles("7", NOW, tx));
    expect(rows).toMatchObject([
      { title: "One", typeName: "fx", starts: 5, solves: 2 },
    ]);
  });

  it("the funnel follows consenting visitors from landing to start to solve", async () => {
    const rows = await figures((tx) => getAdminFunnel("7", NOW, tx));
    expect(rows).toEqual([
      { source: "print", campaign: "", landings: 1, starts: 1, solves: 1 },
      { source: "print", campaign: "spring", landings: 1, starts: 1, solves: 0 },
    ]);
  });

  it("starts by country and by device", async () => {
    const audience = await figures((tx) => getAdminAudience("7", NOW, tx));
    expect(audience).toEqual({
      countries: [
        { country: "GB", starts: 6 },
        { country: "US", starts: 2 },
      ],
      devices: [
        { device: "desktop", starts: 3 },
        { device: "mobile", starts: 2 },
      ],
    });
  });

  it("in summer time, days and the window edge are London days", async () => {
    const summer = new Date("2026-07-10T12:00:00Z");
    const { points: days } = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      await tx.execute(sql`delete from daily_event_counts`);
      await createFixtureSubtype(tx);
      const [{ id: puzzleId }] = await tx
        .insert(puzzles)
        .values({ typeKey: "fx", slug: "bst", title: "BST", difficulty: 1 })
        .returning({ id: puzzles.id });
      const start = (occurredAt: Date) => ({
        kindKey: "puzzle_started",
        occurredAt,
        puzzleId,
        signedIn: false,
        deviceType: "desktop" as const,
      });
      await tx.insert(events).values([
        start(new Date("2026-07-03T22:30:00Z")),
        start(new Date("2026-07-03T23:30:00Z")),
        start(new Date("2026-07-08T23:30:00Z")),
      ]);
      return getAdminDaily("7", summer, tx);
    });
    expect(days.filter(({ starts }) => starts > 0)).toEqual([
      { day: "2026-07-04", starts: 1, solves: 0 },
      { day: "2026-07-09", starts: 1, solves: 0 },
    ]);
  });

  it("an empty database reads as zeros and no rows", async () => {
    const result = await rolledBack(async (tx) => {
      await upsertEventKinds(tx);
      await tx.execute(sql`delete from daily_event_counts`);
      return {
        tiles: await getAdminTiles("7", NOW, tx),
        funnel: await getAdminFunnel("7", NOW, tx),
      };
    });
    expect(result.tiles).toMatchObject({ starts: 0, solves: 0, play: 0 });
    expect(result.funnel).toEqual([]);
  });
});
