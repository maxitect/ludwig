import { sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { createFixtureSubtype, rolledBack, type Tx } from "@/db/integrity/harness";
import { events, puzzles } from "@/db/schema";
import { rollUpDay, upsertEventKinds } from "./analytics";

vi.mock("./user", () => ({ requireAdmin: async () => ({ id: "admin" }) }));
const { getAdminAppLaunches, getAdminAppTotals } = await import("./admin-overview");

/** 12:00 on 10 March 2026 in London. */
const NOW = new Date("2026-03-10T12:00:00Z");

type Kind =
  | "install_offered"
  | "install_prompted"
  | "installed"
  | "app_opened"
  | "puzzle_started"
  | "puzzle_solved";

async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await tx.execute(sql`delete from events`);
  await tx.execute(sql`delete from daily_event_counts`);
  await createFixtureSubtype(tx);
  const [{ id: puzzleId }] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "one", title: "One", difficulty: 1, publishedAt: new Date("2026-01-01T00:00:00Z") })
    .returning({ id: puzzles.id });
  const event = (kindKey: Kind, day: string, extra: { standalone?: boolean } = {}) => ({
    kindKey,
    occurredAt: new Date(`${day}T12:00:00Z`),
    puzzleId: kindKey.startsWith("puzzle") ? puzzleId : null,
    signedIn: false,
    deviceType: "mobile" as const,
    ...extra,
  });
  const app = { standalone: true };
  await tx.insert(events).values([
    // 8 March is rolled up below.
    event("install_offered", "2026-03-08"),
    event("install_offered", "2026-03-08"),
    event("install_prompted", "2026-03-08"),
    event("installed", "2026-03-08"),
    event("app_opened", "2026-03-08", app),
    event("puzzle_started", "2026-03-08", app),
    event("puzzle_started", "2026-03-08"),
    // Today, read from the raw rows.
    event("install_offered", "2026-03-10"),
    event("app_opened", "2026-03-10", app),
    event("app_opened", "2026-03-10", app),
    event("puzzle_solved", "2026-03-10", app),
    event("puzzle_solved", "2026-03-10"),
    event("puzzle_solved", "2026-03-10"),
    event("puzzle_solved", "2026-03-10"),
    // Before the range.
    event("app_opened", "2026-01-05", app),
  ]);
  await rollUpDay("2026-03-08", tx);
}

const figures = <T>(read: (tx: Tx) => Promise<T>) =>
  rolledBack(async (tx) => {
    await setUp(tx);
    return read(tx);
  });

describe("the installed app's figures", () => {
  it("adds the rolled-up day to today, each event once, split by display mode", async () => {
    expect(await figures((tx) => getAdminAppTotals("7", NOW, tx))).toEqual({
      offered: 3,
      prompted: 1,
      installed: 1,
      appStarts: 1,
      appSolves: 1,
      browserStarts: 1,
      browserSolves: 3,
    });
  });

  it("gives launches a day, with a day without any at zero", async () => {
    const { points } = await figures((tx) => getAdminAppLaunches("7", NOW, tx));
    expect(points).toHaveLength(7);
    expect(points.slice(-3)).toEqual([
      { day: "2026-03-08", launches: 1 },
      { day: "2026-03-09", launches: 0 },
      { day: "2026-03-10", launches: 2 },
    ]);
  });

  it("cuts days at London midnight in summer, between the rolled-up day and today", async () => {
    const { points } = await figures(async (tx) => {
      await tx.execute(sql`delete from events`);
      await tx.execute(sql`delete from daily_event_counts`);
      const launch = (at: string) => ({
        kindKey: "app_opened" as const,
        occurredAt: new Date(at),
        signedIn: false,
        deviceType: "mobile" as const,
        standalone: true,
      });
      // Midnight in London on 10 June is 23:00 UTC on 9 June.
      await tx.insert(events).values([
        launch("2026-06-08T22:59:59Z"),
        launch("2026-06-08T23:00:00Z"),
        launch("2026-06-09T22:59:59Z"),
        launch("2026-06-09T23:00:00Z"),
      ]);
      await rollUpDay("2026-06-09", tx);
      const now = new Date("2026-06-09T23:30:00Z");
      return getAdminAppLaunches("7", now, tx);
    });
    expect(points.slice(-3)).toEqual([
      { day: "2026-06-08", launches: 1 },
      { day: "2026-06-09", launches: 2 },
      { day: "2026-06-10", launches: 1 },
    ]);
  });
});
