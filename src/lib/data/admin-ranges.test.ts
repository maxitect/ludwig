import { describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import { dailyEventCounts, events, puzzles } from "@/db/schema";
import { createFixtureSubtype, rolledBack, type Tx } from "@/db/integrity/harness";
import { rollUpDay, upsertEventKinds } from "./analytics";

vi.mock("./user", () => ({ requireAdmin: async () => ({ id: "admin" }) }));
const { getAdminDaily, getAdminTiles } = await import("./admin");

/** 12:00 on 10 July 2026 in London (BST). */
const NOW = new Date("2026-07-10T11:00:00Z");

/**
 * Rollup only: 5 Jul 2022 (4), 12 Feb 2024 (3), 31 Dec 2025 (2). Raw only: 30 Jun 2026 at 23:30 BST (1), 1 Jul 2026
 * at 00:30 BST (1, 23:30Z, so it belongs to July in London), today (1). Both: 8 Jul 2026 (2 raw rows, then rolled up).
 */
async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await tx.execute(sql`delete from daily_event_counts`);
  await createFixtureSubtype(tx);
  const [{ id: puzzleId }] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "ranges", title: "Ranges", difficulty: 1 })
    .returning({ id: puzzles.id });
  const start = (occurredAt: string) => ({
    kindKey: "puzzle_started" as const,
    occurredAt: new Date(occurredAt),
    puzzleId,
    signedIn: false,
    deviceType: "desktop" as const,
  });
  await tx.insert(events).values([
    start("2026-06-30T22:30:00Z"),
    start("2026-06-30T23:30:00Z"),
    start("2026-07-08T09:00:00Z"),
    start("2026-07-08T10:00:00Z"),
    start("2026-07-10T08:00:00Z"),
  ]);
  await rollUpDay("2026-07-08", tx);
  const rolled = (day: string, count: number) => ({
    day,
    kindKey: "puzzle_started" as const,
    typeKey: "fx",
    consented: false,
    signedIn: false,
    events: count,
  });
  await tx
    .insert(dailyEventCounts)
    .values([rolled("2022-07-05", 4), rolled("2024-02-12", 3), rolled("2025-12-31", 2)]);
}

const buckets = async (range: Parameters<typeof getAdminDaily>[0]) =>
  rolledBack(async (tx) => {
    await setUp(tx);
    const { bucket, points } = await getAdminDaily(range, NOW, tx);
    const tiles = await getAdminTiles(range, NOW, tx);
    return {
      bucket,
      first: points[0].day,
      last: points.at(-1)!.day,
      filled: points.filter(({ starts }) => starts > 0).map(({ day, starts }) => [day, starts]),
      total: points.reduce((sum, { starts }) => sum + starts, 0),
      tile: tiles.starts,
    };
  });

describe("every range is bucketed as stated, and no event is counted twice", () => {
  it("7 days by day", async () => {
    const result = await buckets("7");
    expect(result).toMatchObject({ bucket: "day", first: "2026-07-04", last: "2026-07-10", total: 3, tile: 3 });
    expect(result.filled).toEqual([["2026-07-08", 2], ["2026-07-10", 1]]);
  });

  it("30 days by day, with the summer-time edge on the London day", async () => {
    const result = await buckets("30");
    expect(result.bucket).toBe("day");
    expect(result.filled).toEqual([
      ["2026-06-30", 1],
      ["2026-07-01", 1],
      ["2026-07-08", 2],
      ["2026-07-10", 1],
    ]);
    expect(result.total).toBe(5);
  });

  it("90 days and 6 months by week, Monday first", async () => {
    for (const range of ["90", "180"] as const) {
      const result = await buckets(range);
      expect(result.bucket).toBe("week");
      expect(result.filled.slice(-2)).toEqual([["2026-06-29", 2], ["2026-07-06", 3]]);
      expect(result.last).toBe("2026-07-06");
    }
    expect((await buckets("180")).filled[0]).toEqual(["2026-06-29", 2]);
  });

  it("1 year by month, reaching the rollup-only day", async () => {
    const result = await buckets("365");
    expect(result).toMatchObject({ bucket: "month", first: "2025-07-01", last: "2026-07-01", total: 7, tile: 7 });
    expect(result.filled).toEqual([["2025-12-01", 2], ["2026-06-01", 1], ["2026-07-01", 4]]);
  });

  it("5 years by month", async () => {
    const result = await buckets("1825");
    expect(result).toMatchObject({ bucket: "month", first: "2021-07-01", total: 14, tile: 14 });
    expect(result.filled.map(([day]) => day)).toEqual([
      "2022-07-01",
      "2024-02-01",
      "2025-12-01",
      "2026-06-01",
      "2026-07-01",
    ]);
  });

  it("all time starts at the first day with any data", async () => {
    const result = await buckets("all");
    expect(result).toMatchObject({ bucket: "month", first: "2022-07-01", last: "2026-07-01", total: 14, tile: 14 });
  });
});
