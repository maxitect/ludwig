import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { puzzles, volumes } from "@/db/schema";
import { registry } from "@/puzzles/registry";
import { seed } from "../../../scripts/seed";
import { generateDailies } from "./daily-puzzles";
import { getPuzzleSummary, getSitemapPuzzles, getTypeCard } from "./catalogue";
import { getPuzzleLock } from "./desk-drawers";
import { getPuzzlePayload } from "./previews";
import { getThisWeeksPrintPack } from "./print-pack";
import { getPuzzleForPlay } from "./puzzles";
import { getQuickPlayCandidates } from "./quick-play";
import { getPickCatalogue } from "./recommendations";
import { getReverseChessHub } from "./reverse-chess";
import { getWeeklySchedule } from "./weekly";

const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife: (life: unknown) => cacheLife(life), cacheTag: () => {} }));

const untilMidnight = { revalidate: 60 * 60, stale: 300, expire: 60 * 60 + 1 };
const lives = () => cacheLife.mock.calls.map(([life]) => life);

const VOLUME = "t331-volume";
const [first, last] = ["daily-sudoku-2002-01-01", "daily-sudoku-2002-01-02"];
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
const cleanUp = async () => {
  await db.delete(puzzles).where(like(puzzles.slug, "daily-sudoku-2002-%"));
  await db.delete(volumes).where(eq(volumes.slug, VOLUME));
};

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  await cleanUp();
  await generateDailies(db, registry, { typeKey: "sudoku", from: "2002-01-01", days: 2 });
  const [volume] = await db.insert(volumes).values({ slug: VOLUME, title: VOLUME, cover: "ink", sort: 99 }).returning();
  for (const [index, slug] of [first, last].entries()) {
    await db.update(puzzles).set({ volumeId: volume.id, volumePosition: index + 1 }).where(eq(puzzles.slug, slug));
  }
}, 60_000);
afterAll(async () => {
  await cleanUp();
  rmSync(contentDir, { recursive: true, force: true });
});

/** These lives are what lets Neon's compute sleep (SPEC §7.7): each read that shortens one wakes it again. */
describe("cache lives of the shared reads", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-31T23:00:00Z") });
    cacheLife.mockClear();
    return () => vi.useRealTimers();
  });

  it("holds a published puzzle until the next deploy", async () => {
    await getPuzzleSummary("sudoku", first);
    const play = await getPuzzleForPlay("sudoku", first);
    await getPuzzlePayload("sudoku", play!.puzzle.id);
    await getPuzzleLock("sudoku", first);
    expect(lives()).toEqual(["max", "max", "max", "max"]);
  });

  it("ends the last puzzle of a volume at London midnight, when a next one may open", async () => {
    await getPuzzleSummary("sudoku", last);
    expect(lives()).toEqual([untilMidnight]);
  });

  it("asks again within a minute for a puzzle that is not published", async () => {
    await getPuzzleSummary("sudoku", "no-such-puzzle");
    await getPuzzleForPlay("sudoku", "no-such-puzzle");
    await getPuzzleLock("sudoku", "no-such-puzzle");
    expect(lives()).toEqual(["unpublished", "unpublished", "unpublished"]);
  });

  it("ends a list a date can change at London midnight", async () => {
    await getReverseChessHub();
    await getWeeklySchedule("2026-12-28");
    await getThisWeeksPrintPack();
    await getSitemapPuzzles();
    await getQuickPlayCandidates();
    await getPickCatalogue();
    expect(lives().filter((life) => life !== "days")).toEqual(Array(6).fill(untilMidnight));
  });

  it("ends what a type's card shows at London midnight, when a puzzle dated that day may stand for the type", async () => {
    expect(await getTypeCard("sudoku")).toMatchObject({ name: "Sudoku" });
    expect(lives()[0]).toEqual(untilMidnight);
    expect(await getTypeCard("no-such-type")).toBeNull();
  });
});
