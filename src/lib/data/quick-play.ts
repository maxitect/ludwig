import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { sql } from "drizzle-orm";
import { TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import { attemptsWithSavedState } from "@/lib/data/saved-state";
import { isListed } from "@/lib/data/puzzles";
import { untilLondonMidnight } from "@/utils/london-time";
import type { QuickPlayCandidate } from "@/lib/quick-play";

/** Every published puzzle outside The Snowed-In Case, with only what the picker reads. */
export async function getQuickPlayCandidates(): Promise<QuickPlayCandidate[]> {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  const rows = await db.query.puzzles.findMany({
    columns: {
      id: true,
      typeKey: true,
      slug: true,
      difficulty: true,
      volumePosition: true,
    },
    where: {
      RAW: isListed,
      OR: [
        { volumeId: { isNull: true } },
        { volume: { slug: { ne: TRAIL_VOLUME } } },
      ],
    },
    with: {
      volume: { columns: { sort: true } },
      daily: { columns: { date: true } },
      gearDaily: { columns: { date: true } },
    },
  });
  return rows.map(({ volume, daily, gearDaily, ...puzzle }) => ({
    ...puzzle,
    volumeSort: volume?.sort ?? null,
    dailyDate: daily?.date ?? gearDaily?.date ?? null,
  }));
}

/** The account's completed puzzles, and its unfinished attempts with saved state, newest first. */
export async function getQuickPlayHistory(userId: string) {
  const [solved, unfinished] = await Promise.all([
    db.query.attempts.findMany({
      where: { userId, completedAt: { isNotNull: true } },
      columns: { puzzleId: true },
    }),
    db.query.attempts.findMany({
      where: {
        userId,
        completedAt: { isNull: true },
        RAW: (attempt) => sql`${attempt.id} in (${attemptsWithSavedState})`,
      },
      columns: { puzzleId: true, lastSavedAt: true },
      orderBy: { lastSavedAt: "desc" },
    }),
  ]);
  return {
    solvedIds: solved.map(({ puzzleId }) => puzzleId),
    unfinished: unfinished.map(({ puzzleId, lastSavedAt }) => ({
      puzzleId,
      touchedAt: lastSavedAt.getTime(),
    })),
  };
}
