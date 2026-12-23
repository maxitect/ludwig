import { sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { createFixtureSubtype, rolledBack, type Tx } from "@/db/integrity/harness";
import { events, puzzles, visitors } from "@/db/schema";
import { rollUpDay, upsertEventKinds } from "./analytics";

vi.mock("./user", () => ({ requireAdmin: async () => ({ id: "admin" }) }));
const { getAdminAppLaunches, getAdminAppTotals, getAdminAppVisitors } = await import("./admin-overview");

/** 12:00 on 10 March 2026 in London. */
const NOW = new Date("2026-03-10T12:00:00Z");
const OPENER = "11111111-1111-4111-8111-111111111111";
const OLD_OPENER = "22222222-2222-4222-8222-222222222222";
const TAB_ONLY = "33333333-3333-4333-8333-333333333333";
const GONE = "44444444-4444-4444-8444-444444444444";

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
  await tx.insert(visitors).values([{ id: OPENER }, { id: OLD_OPENER }, { id: TAB_ONLY }, { id: GONE }]);
  const event = (kindKey: Kind, day: string, extra: { standalone?: boolean; visitorId?: string } = {}) => ({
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
    event("app_opened", "2026-03-08", { ...app, visitorId: OPENER }),
    event("puzzle_started", "2026-03-08", { ...app, visitorId: OPENER }),
    event("puzzle_started", "2026-03-08"),
    // Today, read from the raw rows.
    event("install_offered", "2026-03-10"),
    event("app_opened", "2026-03-10", app),
    event("app_opened", "2026-03-10", { ...app, visitorId: OLD_OPENER }),
    event("puzzle_solved", "2026-03-10", { ...app, visitorId: OPENER }),
    event("puzzle_solved", "2026-03-10", { visitorId: OLD_OPENER }),
    event("puzzle_solved", "2026-03-10", { visitorId: TAB_ONLY }),
    event("puzzle_solved", "2026-03-10"),
    // Before the range: an earlier opening, and a visitor not seen in the range at all.
    event("app_opened", "2026-01-05", { ...app, visitorId: OLD_OPENER }),
    event("app_opened", "2026-01-05", { ...app, visitorId: GONE }),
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
      launches: 3,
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

  it("splits the consenting visitors of the range by whether they have ever opened the app", async () => {
    expect(await figures((tx) => getAdminAppVisitors("7", NOW, tx))).toEqual({
      openers: 2,
      firstOpened: 1,
      openerSolves: 2,
      others: 1,
      otherSolves: 1,
    });
  });
});
