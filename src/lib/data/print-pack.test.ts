import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PRINTABLE_TYPES } from "@/config/printable";
import { db } from "@/db";
import { puzzles, weeklyPuzzles } from "@/db/schema";
import { registry } from "@/puzzles/registry";
import { seed } from "../../../scripts/seed";
import { generateDailies } from "./daily-puzzles";
import { PACK_SIZE, getPrintPack } from "./print-pack";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
const weekOne = "2001-03-05";
const weekTwo = "2001-03-12";
const emptyWeek = "2001-03-19";
const slug = (typeKey: string, date: string) => `daily-${typeKey}-${date}`;

async function idOf(typeKey: string, date: string) {
  const row = await db.query.puzzles.findFirst({
    where: { slug: slug(typeKey, date) },
    columns: { id: true },
  });
  return row!.id;
}

const cleanUp = async () => {
  await db.delete(weeklyPuzzles).where(inArray(weeklyPuzzles.weekStart, [weekOne, weekTwo, emptyWeek]));
  await db.delete(puzzles).where(like(puzzles.slug, "daily-%-2001-03-%"));
};

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  await cleanUp();
  const printable = ["sudoku", "futoshiki", "kakuro", "fillomino", "norinori", "star-battle"];
  for (const typeKey of [...printable, "troix"]) {
    await generateDailies(db, registry, { typeKey, from: "2001-03-02", days: 1 });
  }
  await generateDailies(db, registry, { typeKey: "sudoku", from: "2001-03-01", days: 1 });
  await generateDailies(db, registry, { typeKey: "norinori", from: "2001-03-06", days: 1 });
  await db.insert(weeklyPuzzles).values([
    { weekStart: weekOne, slot: "first", puzzleId: await idOf("sudoku", "2001-03-01") },
    { weekStart: weekOne, slot: "second", puzzleId: await idOf("futoshiki", "2001-03-02") },
    { weekStart: weekTwo, slot: "first", puzzleId: await idOf("troix", "2001-03-02") },
    { weekStart: weekTwo, slot: "second", puzzleId: await idOf("kakuro", "2001-03-02") },
  ]);
}, 120_000);

afterAll(async () => {
  await cleanUp();
  rmSync(contentDir, { recursive: true, force: true });
});

const slugsOf = (pack: Awaited<ReturnType<typeof getPrintPack>>) => pack.map(({ slug }) => slug);

describe("getPrintPack", () => {
  it("holds the week's printable puzzles in slot order, then fills up from the newest dailies", async () => {
    const pack = await getPrintPack(weekOne);

    expect(pack).toHaveLength(PACK_SIZE);
    expect(slugsOf(pack).slice(0, 2)).toEqual([slug("sudoku", "2001-03-01"), slug("futoshiki", "2001-03-02")]);
    const filled = pack.slice(2);
    expect(new Set(slugsOf(pack)).size).toBe(PACK_SIZE);
    expect(new Set(filled.map(({ typeKey }) => typeKey)).size).toBe(filled.length);
    expect(filled.every(({ typeKey }) => PRINTABLE_TYPES.has(typeKey))).toBe(true);
    expect(slugsOf(filled)).not.toContain(slug("futoshiki", "2001-03-02"));
    expect(slugsOf(filled)).not.toContain(slug("norinori", "2001-03-06"));
    expect(filled.every(({ slug }) => /-2001-03-0[1-5]$/.test(slug))).toBe(true);
  });

  it("leaves out a week's puzzle that cannot be printed, and a different week gives a different pack", async () => {
    const pack = await getPrintPack(weekTwo);

    expect(pack).toHaveLength(PACK_SIZE);
    expect(pack[0].slug).toBe(slug("kakuro", "2001-03-02"));
    expect(pack.every(({ typeKey }) => PRINTABLE_TYPES.has(typeKey))).toBe(true);
    expect(slugsOf(pack)).not.toContain(slug("troix", "2001-03-02"));
    expect(slugsOf(pack)).toContain(slug("norinori", "2001-03-06"));
    expect(slugsOf(pack)).not.toEqual(slugsOf(await getPrintPack(weekOne)));
  });

  it("is made of dailies alone for a week with no puzzle set", async () => {
    const pack = await getPrintPack(emptyWeek);
    const dailies = await db.query.dailyPuzzles.findMany({
      where: { puzzleId: { in: pack.map(({ id }) => id) } },
      columns: { puzzleId: true },
    });

    expect(pack).toHaveLength(PACK_SIZE);
    expect(dailies).toHaveLength(pack.length);
  });
});
