import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { dailyPuzzles, puzzles, userFavouriteTypes } from "@/db/schema";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";
import { registry } from "@/puzzles/registry";
import { addDays, londonDate, londonMidnight } from "@/utils/london-time";
import { content } from "../../../content/crossword/fresh-ink";
import { seed } from "../../../scripts/seed";
import { upsertPuzzle } from "./puzzle-upsert";

const current = vi.hoisted(() => ({ userId: "" }));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("@/lib/data/user", () => ({
  getCurrentUser: vi.fn(),
  requireUser: vi.fn(async () => ({ id: current.userId, name: "Test" })),
}));

const { getCatalogue, getPuzzleStaticParams, getTypeCatalogue } = await import(
  "./catalogue"
);
const { getFavouriteShelf } = await import("./favourites");
const { getRecommendations } = await import("./recommendations");
const { selectFavouriteDigests } = await import("./notifications");

const PREFIX = "zz-authored-";
const today = londonDate(new Date());
const PAST = 30;

const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
const slugOf = (n: number) => `${PREFIX}${String(n).padStart(2, "0")}`;
const author = (n: number, daily: string) =>
  upsertPuzzle(db, registry, {
    typeKey: "crossword",
    meta: {
      slug: slugOf(n),
      title: `Authored ${String(99 - n).padStart(2, "0")}`,
      difficulty: 1,
      daily,
    },
    content,
  });

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  current.userId = await createTestUser("authored-daily");
  await db
    .insert(userFavouriteTypes)
    .values({ userId: current.userId, typeKey: "crossword" });
  for (let n = 0; n < PAST; n++) await author(n, addDays("2003-02-01", n));
  await author(PAST, today);
  await author(PAST + 1, addDays(today, 1));
}, 120_000);

afterAll(async () => {
  await db.delete(puzzles).where(like(puzzles.slug, `${PREFIX}%`));
  await deleteTestUsers();
  rmSync(contentDir, { recursive: true, force: true });
});

describe("authored dailies", () => {
  it("publishes at London midnight of the date with a null generator version", async () => {
    const [row] = await db
      .select({
        publishedAt: puzzles.publishedAt,
        date: dailyPuzzles.date,
        version: dailyPuzzles.generatorVersion,
      })
      .from(puzzles)
      .innerJoin(dailyPuzzles, eq(dailyPuzzles.puzzleId, puzzles.id))
      .where(eq(puzzles.slug, slugOf(PAST)));
    expect(row).toEqual({
      publishedAt: londonMidnight(today),
      date: today,
      version: null,
    });
  });

  it("orders the type page's Daily shelf by date, newest first, 14 at most", async () => {
    const catalogue = await getTypeCatalogue("crossword");
    const dailies = catalogue!.puzzles.filter(({ style }) => style === "Daily");
    expect(dailies).toHaveLength(14);
    expect(catalogue!.puzzles.slice(0, 14)).toEqual(dailies);
    const dates = dailies.map(({ dailyDate }) => dailyDate!);
    expect(dates).toEqual(dates.toSorted().reverse());
    expect(dailies[0]).toMatchObject({
      slug: slugOf(PAST),
      title: `Authored ${99 - PAST}`,
      dailyDate: today,
    });
    expect(dailies.map(({ slug }) => slug)).not.toContain(slugOf(PAST + 1));
    expect(catalogue!.puzzleIds).toHaveLength(PAST + 1);
  });

  it("prerenders only the shelf's dailies, and never a future one", async () => {
    const params = await getPuzzleStaticParams();
    const authored = params.filter(({ slug }) => slug.startsWith(PREFIX));
    expect(authored).toHaveLength(14);
    expect(authored.map(({ slug }) => slug)).not.toContain(slugOf(PAST + 1));
  });

  it("gives no New marker, in the catalogue or on the shelf", async () => {
    const crossword = (await getCatalogue())
      .flatMap(({ types }) => types)
      .find(({ key }) => key === "crossword");
    expect(crossword).toMatchObject({ published: PAST + 1, newCount: 0 });
    const type = await getTypeCatalogue("crossword");
    expect(type!.puzzles.filter(({ isNew }) => isNew)).toEqual([]);
  });

  it("does not count towards a favourite type's fresh puzzles", async () => {
    const shelf = await getFavouriteShelf(current.userId);
    expect(shelf.find(({ key }) => key === "crossword")?.fresh).toBe(0);
  });

  it("is not in the favourites digest's new puzzles", async () => {
    const rows = await selectFavouriteDigests(new Date());
    const slugs = rows.flatMap(({ puzzles: list }) => list.map(({ slug }) => slug));
    expect(slugs.filter((slug) => slug.startsWith(PREFIX))).toEqual([]);
  });

  it("is not a recommendation candidate", async () => {
    const { picks } = await getRecommendations();
    expect(picks.filter(({ slug }) => slug.startsWith(PREFIX))).toEqual([]);
  });
});
