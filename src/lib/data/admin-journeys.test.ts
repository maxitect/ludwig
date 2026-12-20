import { describe, expect, it, vi } from "vitest";
import { events, puzzles, visitors } from "@/db/schema";
import { createFixtureSubtype, rolledBack, type Tx } from "@/db/integrity/harness";
import { upsertEventKinds } from "./analytics";
import { filterVisits, summariseSources } from "@/utils/admin-journeys";

vi.mock("./user", () => ({ requireAdmin: async () => ({ id: "admin" }) }));
const { getAdminJourneys } = await import("./admin-journeys");

const NOW = new Date("2026-12-14T12:00:00Z");
const at = (minutes: number) => new Date(NOW.getTime() - 60 * 60_000 + minutes * 60_000);
const base = { signedIn: false, deviceType: "desktop" } as const;

async function seed(tx: Tx) {
  await upsertEventKinds(tx);
  await createFixtureSubtype(tx);
  const [puzzle] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "made-up", title: "Made up", difficulty: 1, publishedAt: new Date("2020-01-01") })
    .returning({ id: puzzles.id });
  const [tagged, search, direct] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
  await tx.insert(visitors).values([{ id: tagged }, { id: search }, { id: direct }]);
  const entry = (visitorId: string, minutes: number, referrerHost?: string) => ({
    ...base, kindKey: "entry" as const, visitorId, path: "/", referrerHost, occurredAt: at(minutes),
  });
  const step = (visitorId: string, minutes: number, path: string) => ({
    ...base, kindKey: "page_step" as const, visitorId, path, occurredAt: at(minutes),
  });
  const play = (visitorId: string, minutes: number, kindKey: "puzzle_started" | "puzzle_solved") => ({
    ...base, kindKey, visitorId, puzzleId: puzzle.id, occurredAt: at(minutes),
  });
  await tx.insert(events).values([
    { ...base, kindKey: "landing", visitorId: tagged, utmSource: "print", occurredAt: at(0) },
    entry(tagged, 0),
    step(tagged, 1, "/puzzles"),
    play(tagged, 2, "puzzle_started"),
    play(tagged, 3, "puzzle_solved"),
    entry(search, 5, "www.google.com"),
    step(search, 6, "/about"),
    play(search, 7, "puzzle_started"),
    entry(direct, 10),
    step(direct, 11, "/play"),
    entry(direct, 51),
    step(direct, 52, "/print"),
  ]);
}

describe("getAdminJourneys", () => {
  it("derives four visits, splitting a visitor's events at a 40-minute gap, and adds the sources up", async () => {
    const visits = await rolledBack(async (tx) => {
      await seed(tx);
      return getAdminJourneys("7", NOW, tx);
    });
    expect(visits).toHaveLength(4);
    const direct = visits.filter((visit) => visit.source === "direct");
    expect(direct.map((visit) => visit.paths)).toEqual([["/", "/print"], ["/", "/play"]]);
    const summary = summariseSources(visits);
    expect(summary).toEqual([
      { source: "direct", visits: 2, started: 0, solved: 0 },
      { source: "print", visits: 1, started: 1, solved: 1 },
      { source: "search", visits: 1, started: 1, solved: 0 },
    ]);
    expect(summary.reduce((sum, row) => sum + row.visits, 0)).toBe(visits.length);
    expect(visits.find((visit) => visit.source === "print")?.solved).toEqual(["fx/made-up"]);
    expect(filterVisits(visits, undefined, "none")).toHaveLength(2);
    expect(filterVisits(visits, "search", "started")).toHaveLength(1);
  });
});
