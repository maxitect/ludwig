import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { stepPublishedAt, TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import { puzzleCategories, puzzleTypes, puzzles } from "@/db/schema";
import { registry } from "@/puzzles/__fixture/registry";
import { seed } from "../../../scripts/seed";
import { getPuzzleSummary } from "./catalogue";
import { getTrailSteps, TRAIL_STEP_COLUMNS } from "./trail";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const lookups = {
  categories: [{ key: "__fixture", name: "Fixture", sort: 99 }],
  types: [
    {
      key: "__fixture",
      categoryKey: "__fixture",
      name: "Fixture",
      description: "Test-only type",
      subtypeTable: "fixture_puzzles",
      sort: 99,
    },
  ],
  volumes: [
    {
      slug: TRAIL_VOLUME,
      title: "The Snowed-In Case",
      cover: "ink" as const,
      sort: 5,
    },
  ],
};

const PAST_ANCHOR = "2001-01-07";
const FUTURE_ANCHOR = "2098-01-07";
const TODAY = "2026-12-01";
const STEPS = [1, 2, 3];

const dirs: string[] = [];
/** Node caches imports by path, so each seed needs its own directory. */
async function seedAt(airDate: string) {
  const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-trail-"));
  dirs.push(contentDir);
  mkdirSync(path.join(contentDir, "__fixture"));
  for (const step of STEPS) {
    writeFileSync(
      path.join(contentDir, "__fixture", `step-${step}.ts`),
      `export const meta = { slug: "step-${step}", title: "Step ${step}", difficulty: 2, volume: "${TRAIL_VOLUME}", volumePosition: ${step}, publishedAt: new Date("${stepPublishedAt(step, airDate).toISOString()}") };
export const content = { note: "n", items: [{ position: 0, label: "a" }] };
`,
    );
  }
  const result = await seed({ db, registry, contentDir, lookups });
  expect(result.failures).toEqual([]);
}

const cleanUp = async () => {
  await db.delete(puzzles).where(eq(puzzles.typeKey, "__fixture"));
  await db.delete(puzzleTypes).where(eq(puzzleTypes.key, "__fixture"));
  await db
    .delete(puzzleCategories)
    .where(eq(puzzleCategories.key, "__fixture"));
};

beforeAll(async () => {
  await cleanUp();
  await seedAt(PAST_ANCHOR);
}, 60_000);
afterAll(async () => {
  await cleanUp();
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe("getTrailSteps", () => {
  it("selects only the identifying columns, never a payload or a solution", () => {
    expect(Object.keys(TRAIL_STEP_COLUMNS).toSorted()).toEqual([
      "id",
      "publishedAt",
      "slug",
      "title",
      "typeKey",
      "volumePosition",
    ]);
  });

  it("returns the steps in order with their London release day", async () => {
    const steps = await getTrailSteps(TODAY);
    expect(steps.map(({ position }) => position)).toEqual(STEPS);
    expect(steps.map(({ opens }) => opens)).toEqual([
      "2001-01-01",
      "2001-01-02",
      "2001-01-03",
    ]);
    expect(steps.every(({ released }) => released)).toBe(true);
    expect(Object.keys(steps[0]).toSorted()).toEqual([
      "id",
      "opens",
      "position",
      "released",
      "slug",
      "title",
      "typeKey",
    ]);
  });

  it("includes steps not yet released, and re-dates them when the anchor moves, keeping their ids", async () => {
    const before = await getTrailSteps(TODAY);
    await seedAt(FUTURE_ANCHOR);
    const after = await getTrailSteps(TODAY);
    expect(after.map(({ id }) => id)).toEqual(before.map(({ id }) => id));
    expect(after.map(({ opens }) => opens)).toEqual([
      "2098-01-01",
      "2098-01-02",
      "2098-01-03",
    ]);
    expect(after.some(({ released }) => released)).toBe(false);
    expect(await getPuzzleSummary("__fixture", "step-1")).toBeNull();
    await seedAt(PAST_ANCHOR);
    expect(await getPuzzleSummary("__fixture", "step-1")).not.toBeNull();
  });

  it("releases each step on its London day, whatever the clock says", async () => {
    const released = async (today: string) =>
      (await getTrailSteps(today)).map((step) => step.released);
    expect(await released("2000-12-31")).toEqual([false, false, false]);
    expect(await released("2001-01-02")).toEqual([true, true, false]);
  });

  it("links 'Next in volume' only to released steps", async () => {
    await seedAt(PAST_ANCHOR);
    await db
      .update(puzzles)
      .set({ publishedAt: new Date("2098-01-01T00:00:00Z") })
      .where(eq(puzzles.slug, "step-2"));
    const summary = await getPuzzleSummary("__fixture", "step-1");
    expect(summary?.next?.slug).toBe("step-3");
  });
});
