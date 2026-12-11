import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import { deskLocks, hiddenPuzzles, puzzles, troixPuzzles } from "@/db/schema";
import { registry } from "@/puzzles/registry";
import { seed } from "../../../scripts/seed";
import { getSitemapPuzzles } from "./catalogue";
import { generateDailies } from "./daily-puzzles";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const prefix = "zz-sitemap-";
const futureDailies = "daily-sudoku-2099-%";
const day = 86_400_000;
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));

async function insertPuzzle(name: string, publishedAt: Date, volume?: { id: string; position: number }) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({
        typeKey: "troix",
        slug: prefix + name,
        title: name,
        difficulty: 1,
        publishedAt,
        volumeId: volume?.id,
        volumePosition: volume?.position,
      })
      .returning({ id: puzzles.id });
    await tx.insert(troixPuzzles).values({ puzzleId: row.id, size: 6 });
    return row.id;
  });
}

const cleanUp = async () => {
  await db.delete(deskLocks).where(eq(deskLocks.place, "right-top"));
  await db.delete(puzzles).where(like(puzzles.slug, `${prefix}%`));
  await db.delete(puzzles).where(like(puzzles.slug, futureDailies));
};

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  await cleanUp();
  const yesterday = new Date(Date.now() - day);
  await insertPuzzle("ordinary", yesterday);
  const locked = await insertPuzzle("locked", yesterday);
  await db.insert(hiddenPuzzles).values({ puzzleId: locked, place: "right-top" });
  await db.insert(deskLocks).values({ place: "right-top", solveThreshold: 1 }).onConflictDoNothing();
  const trail = await db.query.volumes.findFirst({ where: { slug: TRAIL_VOLUME }, columns: { id: true } });
  await insertPuzzle("unreleased-step", new Date(Date.now() + day), { id: trail!.id, position: 99 });
  await generateDailies(db, registry, { typeKey: "sudoku", from: "2099-01-01", days: 1 });
}, 60_000);

afterAll(async () => {
  await cleanUp();
  rmSync(contentDir, { recursive: true, force: true });
});

describe("getSitemapPuzzles", () => {
  it("lists every type and an ordinary puzzle, but no locked, unreleased or future page", async () => {
    const types = await getSitemapPuzzles();
    const slugs = types.flatMap(({ puzzles }) => puzzles.map(({ slug }) => slug));

    expect(types.map(({ key }) => key).toSorted()).toEqual(Object.keys(registry).toSorted());
    expect(slugs).toContain(`${prefix}ordinary`);
    expect(slugs).not.toContain(`${prefix}locked`);
    expect(slugs).not.toContain(`${prefix}unreleased-step`);
    expect(slugs).not.toContain("daily-sudoku-2099-01-01");
    expect(await db.$count(puzzles, like(puzzles.slug, futureDailies))).toBe(1);
  });
});
