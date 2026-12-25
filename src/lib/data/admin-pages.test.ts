import { describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import { events, puzzles, searchDailyPages, searchDailyTotals, webDailyPaths, webDailyTotals } from "@/db/schema";
import { createFixtureSubtype, rolledBack, type Tx } from "@/db/integrity/harness";
import { upsertEventKinds } from "./analytics";
import { arrangePages, joinPages, OTHER_HOSTS, seenNotClicked } from "@/utils/admin-pages";

vi.mock("./user", () => ({ requireAdmin: async () => ({ id: "admin" }) }));
const { getAdminPagesPlay, getAdminPagesSearch, getAdminPagesTraffic } = await import("./admin-pages");

/** 12:00 on 14 December 2026 in London. */
const NOW = new Date("2026-12-14T12:00:00Z");
const PUZZLE = "/puzzles/fx/made-up";
const TYPE = "/puzzles/fx";

const search = (day: string, path: string, clicks: number, impressions: number, position: number) => ({
  day,
  path,
  clicks,
  impressions,
  position,
});
const traffic = (day: string, path: string, visitors: number, pageViews: number) => ({
  day,
  path,
  visitors,
  pageViews,
});

async function setUp(tx: Tx) {
  await upsertEventKinds(tx);
  await tx.execute(sql`delete from daily_event_counts`);
  await tx.delete(searchDailyTotals);
  await tx.delete(webDailyTotals);
  await createFixtureSubtype(tx);
  const days = ["2026-12-10", "2026-12-11", "2026-12-05"];
  await tx.insert(searchDailyTotals).values(days.map((day) => ({ day, clicks: 0, impressions: 0, position: 1 })));
  await tx.insert(webDailyTotals).values(days.map((day) => ({ day, visitors: 0, pageViews: 0 })));
  await tx.insert(searchDailyPages).values([
    search("2026-12-10", PUZZLE, 2, 20, 4),
    search("2026-12-11", PUZZLE, 1, 20, 8),
    search("2026-12-10", TYPE, 1, 10, 2),
    search("2026-12-10", `${TYPE}?difficulty=3`, 1, 30, 4),
    search("2026-12-11", "/about", 0, 5, 8),
    search("2026-12-10", "http://www.ludwigpuzzles.com/about", 1, 4, 3),
    search("2026-12-11", "https://example.org/x", 0, 6, 9),
    search("2026-12-05", "/about", 9, 9, 1),
  ]);
  await tx.insert(webDailyPaths).values([
    traffic("2026-12-10", PUZZLE, 5, 8),
    traffic("2026-12-11", PUZZLE, 4, 6),
    traffic("2026-12-10", TYPE, 3, 3),
    traffic("2026-12-10", "/about", 1, 2),
    traffic("2026-12-05", "/about", 1, 1),
  ]);
  const [{ id: puzzleId }] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "made-up", title: "Made up", difficulty: 1 })
    .returning({ id: puzzles.id });
  const [{ id: otherId }] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "another", title: "Another", difficulty: 1 })
    .returning({ id: puzzles.id });
  const event = (kindKey: "puzzle_started" | "puzzle_solved", at: string, id: string) => ({
    kindKey,
    occurredAt: new Date(at),
    puzzleId: id,
    signedIn: false,
    deviceType: "desktop" as const,
  });
  await tx.insert(events).values([
    event("puzzle_started", "2026-12-10T09:00:00Z", puzzleId),
    event("puzzle_started", "2026-12-11T09:00:00Z", puzzleId),
    event("puzzle_solved", "2026-12-11T09:30:00Z", puzzleId),
    event("puzzle_started", "2026-12-11T10:00:00Z", otherId),
  ]);
}

async function figures() {
  return rolledBack(async (tx) => {
    await setUp(tx);
    const [found, views, played] = await Promise.all([
      getAdminPagesSearch("7", NOW, tx),
      getAdminPagesTraffic("7", NOW, tx),
      getAdminPagesPlay("7", NOW, tx),
    ]);
    return { found, views, played };
  });
}

describe("page funnel reads", () => {
  it("joins the three sources on path with rates computed on read", async () => {
    const { found, views, played } = await figures();
    const rows = joinPages({ search: found.figures, traffic: views, play: played });
    const row = (path: string) => rows.find((candidate) => candidate.path === path);

    expect(row(PUZZLE)).toMatchObject({
      kind: "puzzle",
      impressions: 40,
      clicks: 3,
      ctr: 3 / 40,
      position: 6,
      visitors: 9,
      pageViews: 14,
      starts: 2,
      solves: 1,
      startRate: 2 / 14,
      solveRate: 0.5,
    });
    expect(row(TYPE)).toMatchObject({
      kind: "type",
      impressions: 40,
      clicks: 2,
      visitors: 3,
      pageViews: 3,
      starts: 3,
      solves: 1,
      startRate: null,
      solveRate: 1 / 3,
    });
    expect(row("/about")).toMatchObject({
      kind: "other",
      impressions: 5,
      pageViews: 2,
      starts: null,
      solves: null,
      startRate: null,
      solveRate: null,
    });
    expect(found.last).toBe("2026-12-11");
  });

  it("leaves out of a start rate the starts of days with no page views stored for the page", async () => {
    const played = await rolledBack(async (tx) => {
      await setUp(tx);
      await tx.execute(sql`
        insert into events (kind_key, occurred_at, puzzle_id, signed_in, device_type)
        select 'puzzle_started', at::timestamptz, p.id, false, 'desktop'
          from puzzles p, (values ('2026-12-12T09:00:00Z'), ('2026-12-14T09:00:00Z')) as later(at)
         where p.type_key = 'fx' and p.slug = 'made-up'
      `);
      return Promise.all([getAdminPagesTraffic("7", NOW, tx), getAdminPagesPlay("7", NOW, tx)]);
    });
    const rows = joinPages({ search: null, traffic: played[0], play: played[1] });
    expect(rows.find(({ path }) => path === PUZZLE)).toMatchObject({ starts: 4, startRate: 2 / 14 });
  });

  it("folds query strings into their path and counts every other host as one row", async () => {
    const { found } = await figures();
    expect([...found.figures.keys()].toSorted()).toEqual(["/about", TYPE, OTHER_HOSTS, PUZZLE].toSorted());
    expect(found.figures.get(TYPE)).toMatchObject({ clicks: 2, impressions: 40, position: 3.5 });
    expect(found.figures.get(OTHER_HOSTS)).toMatchObject({ clicks: 1, impressions: 10 });
  });

  it("limits a read to one path", async () => {
    const only = await rolledBack(async (tx) => {
      await setUp(tx);
      return Promise.all([
        getAdminPagesSearch("7", NOW, tx, PUZZLE),
        getAdminPagesTraffic("7", NOW, tx, PUZZLE),
        getAdminPagesPlay("7", NOW, tx, PUZZLE),
      ]);
    });
    expect([...only[0].figures.keys()]).toEqual([PUZZLE]);
    expect([...only[1].keys()]).toEqual([PUZZLE]);
    expect([...only[2].keys()]).toEqual([PUZZLE]);
  });

  it("filters, sorts with blanks last and lists seen-but-not-clicked pages", async () => {
    const { found, views, played } = await figures();
    const rows = joinPages({ search: found.figures, traffic: views, play: played });
    const order = { sort: "impressions" as const, descending: true, show: "all" as const };
    expect(arrangePages(rows, order).map(({ path }) => path).slice(0, 2)).toEqual([PUZZLE, TYPE].toSorted());
    expect(arrangePages(rows, { ...order, show: "puzzles" }).map(({ path }) => path)).toEqual([PUZZLE, "/puzzles/fx/another"]);
    const byStarts = arrangePages(rows, { ...order, sort: "starts" }).map(({ path }) => path);
    expect(byStarts.slice(0, 2)).toEqual([TYPE, PUZZLE]);
    expect(byStarts.at(-1)).toBe(OTHER_HOSTS);

    const { median, rows: unclicked } = seenNotClicked(rows);
    expect(median).toBeCloseTo(0.05);
    expect(unclicked.map(({ path }) => path)).toEqual(["/about"]);
  });
});
