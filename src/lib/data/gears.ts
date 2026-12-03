import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { isListed } from "./puzzles";
import { untilLondonMidnight } from "@/utils/london-time";

const puzzleColumns = {
  id: true,
  slug: true,
  title: true,
  difficulty: true,
} as const;

/** Curated (unseeded) published diagrams, split into plain and Fix the Diagram. */
export async function getGearsCatalogue() {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  const rows = await db.query.puzzles.findMany({
    where: {
      typeKey: "gears",
      RAW: isListed,
      gears: { generatorSeed: { isNull: true } },
    },
    columns: puzzleColumns,
    orderBy: { difficulty: "asc", title: "asc" },
    with: { gears: { columns: { maxAdjustments: true } } },
  });
  const curated = rows.map(({ gears, ...puzzle }) => {
    if (!gears) {
      throw new Error(`Gear puzzle ${puzzle.slug} has no subtype row`);
    }
    return { ...puzzle, fix: gears.maxAdjustments > 0 };
  });
  return {
    diagrams: curated.filter(({ fix }) => !fix),
    fixes: curated.filter(({ fix }) => fix),
  };
}

/**
 * The published daily for a London calendar date, or null when none exists. `date` is a cache key,
 * so the caller reads the clock outside the cache.
 */
export async function getDailyDiagram(date: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("puzzles");
  const daily = await db.query.gearDaily.findFirst({
    where: { date },
    columns: {},
    with: { puzzle: { columns: puzzleColumns, where: { RAW: isListed } } },
  });
  return daily?.puzzle ?? null;
}

/** Published classic gear trains (Mode B), easiest first. Includes the generated dailies. */
export async function getGearTrainCatalogue() {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  return db.query.puzzles.findMany({
    where: { typeKey: "gear-train", RAW: isListed },
    columns: puzzleColumns,
    orderBy: { difficulty: "asc", title: "asc" },
  });
}
