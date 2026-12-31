import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { puzzles, troixPuzzles } from "@/db/schema";
import { registry } from "@/puzzles/registry";
import { addDays, londonDate, londonMidnight } from "@/utils/london-time";
import { seed } from "../../../scripts/seed";
import { getCatalogue, getPuzzleSummary, getSitemapPuzzles, getTypeCatalogue } from "./catalogue";
import { getPuzzleForPlay } from "./puzzles";
import { getQuickPlayCandidates } from "./quick-play";
import { getPickCatalogue } from "./recommendations";
import { getWeekReleases } from "./this-week";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const slug = "zz-dated-curated";
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
const today = londonDate(new Date());
const tomorrow = addDays(today, 1);
const cleanUp = () => db.delete(puzzles).where(eq(puzzles.slug, slug));
let id: string;

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  await cleanUp();
  id = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({ typeKey: "troix", slug, title: slug, difficulty: 1, publishedAt: londonMidnight(tomorrow) })
      .returning({ id: puzzles.id });
    await tx.insert(troixPuzzles).values({ puzzleId: row.id, size: 6 });
    return row.id;
  });
}, 60_000);
afterAll(async () => {
  await cleanUp();
  rmSync(contentDir, { recursive: true, force: true });
});

/** Every shared read that lists puzzles or answers for one, and whether the dated puzzle is in it. */
async function where(day: string) {
  const troix = (await getCatalogue(day)).flatMap(({ types }) => types).find(({ key }) => key === "troix")!;
  return {
    collection: troix.puzzleIds.includes(id),
    shelf: (await getTypeCatalogue("troix", day))!.puzzles.some((puzzle) => puzzle.id === id),
    week: (await getWeekReleases()).added.some((puzzle) => puzzle.id === id),
    quickPlay: (await getQuickPlayCandidates()).some((puzzle) => puzzle.id === id),
    recommendations: (await getPickCatalogue()).candidates.some((puzzle) => puzzle.id === id),
    sitemap: (await getSitemapPuzzles()).some((type) => type.puzzles.some((puzzle) => puzzle.slug === slug)),
    summary: (await getPuzzleSummary("troix", slug)) !== null,
    page: (await getPuzzleForPlay("troix", slug)) !== null,
  };
}
const everywhere = (value: boolean) => ({ collection: value, shelf: value, week: value, quickPlay: value, recommendations: value, sitemap: value, summary: value, page: value });

/** A curated puzzle with a day of its own, as the generated 3D rooms have (T334): no deploy releases it. */
describe("a curated puzzle dated tomorrow", () => {
  it("is nowhere today", async () => {
    expect(await where(today)).toEqual(everywhere(false));
  });

  it("is on the day's own lists as soon as they are asked for", async () => {
    const { collection, shelf } = await where(tomorrow);
    expect({ collection, shelf }).toEqual({ collection: true, shelf: true });
  });

  it("is everywhere once its instant has passed", async () => {
    await db.update(puzzles).set({ publishedAt: new Date(Date.now() - 1000) }).where(eq(puzzles.id, id));
    expect(await where(today)).toEqual(everywhere(true));
  });
});
