import "server-only";
import { createHash } from "node:crypto";
import { and, asc, desc, eq, inArray, lte } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { PRINTABLE_TYPES } from "@/config/printable";
import { db } from "@/db";
import { dailyPuzzles, puzzles, puzzleTypes, weeklyPuzzles } from "@/db/schema";
import { londonWeekStart, untilLondonMidnight } from "@/utils/london-time";
import { isListed } from "./puzzles";

/** A week with fewer printable puzzles than this is filled up from the newest dailies. */
export const PACK_MIN = 4;
export const PACK_SIZE = 6;
const CANDIDATES = 60;

/** Breaks a tie between types on the same day so the pack's mix changes with the week, not always the alphabet's first. */
const shuffleKey = (weekStart: string, typeKey: string) =>
  createHash("md5").update(`${weekStart}/${typeKey}`).digest("hex");

const packColumns = {
  id: puzzles.id,
  typeKey: puzzles.typeKey,
  slug: puzzles.slug,
  title: puzzles.title,
  difficulty: puzzles.difficulty,
  typeName: puzzleTypes.name,
};

/** The week's printable puzzles in slot order, then, when there are fewer than `PACK_MIN`, the newest printable dailies dated on or before the week's Monday (so the pack holds still all week) up to `PACK_SIZE`, one per type first (a tie on the day broken by week), then repeats of a type. */
export async function getPrintPack(weekStart: string) {
  const printable = [...PRINTABLE_TYPES];
  const weekly = await db
    .select(packColumns)
    .from(weeklyPuzzles)
    .innerJoin(puzzles, eq(puzzles.id, weeklyPuzzles.puzzleId))
    .innerJoin(puzzleTypes, eq(puzzleTypes.key, puzzles.typeKey))
    .where(
      and(
        eq(weeklyPuzzles.weekStart, weekStart),
        inArray(puzzles.typeKey, printable),
        isListed(puzzles),
      ),
    )
    .orderBy(asc(weeklyPuzzles.slot));
  if (weekly.length >= PACK_MIN) return weekly.slice(0, PACK_SIZE);

  const newest = await db
    .select({ ...packColumns, date: dailyPuzzles.date })
    .from(dailyPuzzles)
    .innerJoin(puzzles, eq(puzzles.id, dailyPuzzles.puzzleId))
    .innerJoin(puzzleTypes, eq(puzzleTypes.key, puzzles.typeKey))
    .where(
      and(
        inArray(puzzles.typeKey, printable),
        lte(dailyPuzzles.date, weekStart),
        isListed(puzzles),
      ),
    )
    .orderBy(desc(dailyPuzzles.date), asc(puzzles.typeKey))
    .limit(CANDIDATES);
  const taken = new Set(weekly.map(({ id }) => id));
  const candidates = newest
    .filter(({ id }) => !taken.has(id))
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        shuffleKey(weekStart, a.typeKey).localeCompare(shuffleKey(weekStart, b.typeKey)),
    )
    .map(({ date: _date, ...puzzle }) => puzzle);
  const firstOfType = candidates.filter(
    ({ typeKey }, index) => candidates.findIndex((other) => other.typeKey === typeKey) === index,
  );
  const repeats = candidates.filter((puzzle) => !firstOfType.includes(puzzle));
  return [...weekly, ...firstOfType, ...repeats].slice(0, PACK_SIZE);
}

/** The pack for the London week it is read in. Same for every visitor, so it regenerates with the weekly read and the catalogue. */
export async function getThisWeeksPrintPack() {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  const weekStart = londonWeekStart(new Date());
  return { weekStart, puzzles: await getPrintPack(weekStart) };
}
