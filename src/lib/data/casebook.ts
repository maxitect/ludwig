import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { userCategoryStats, userSolves, userStreaks } from "@/db/schema";
import { getCasebookCharts } from "@/lib/data/casebook-charts";
import { requireUser } from "@/lib/data/user";
import { londonDate, londonMidnight, londonWeekStart } from "@/utils/london-time";

const RECENT_SOLVES = 10;

export async function getCasebook() {
  const { id: userId } = await requireUser();
  const now = new Date();
  const weekStart = londonWeekStart(now);
  const [totals, streaks, charts, categories, recent] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::integer`,
        thisWeek: sql<number>`(count(*) filter (where ${userSolves.completedAt} >= ${londonMidnight(weekStart)}))::integer`,
      })
      .from(userSolves)
      .where(eq(userSolves.userId, userId)),
    db
      .select({
        current: userStreaks.currentStreak,
        longest: userStreaks.longestStreak,
      })
      .from(userStreaks)
      .where(eq(userStreaks.userId, userId)),
    getCasebookCharts(userId, londonDate(now), weekStart),
    db
      .select({
        key: userCategoryStats.categoryKey,
        name: userCategoryStats.categoryName,
        solves: userCategoryStats.solves,
        medianDurationMs: userCategoryStats.medianDurationMs,
        bestDurationMs: userCategoryStats.bestDurationMs,
        avgHints: userCategoryStats.avgHints,
      })
      .from(userCategoryStats)
      .where(eq(userCategoryStats.userId, userId))
      .orderBy(userCategoryStats.categorySort),
    db
      .select({
        attemptId: userSolves.attemptId,
        typeKey: userSolves.typeKey,
        typeName: userSolves.typeName,
        puzzleSlug: userSolves.puzzleSlug,
        puzzleTitle: userSolves.puzzleTitle,
        completedAt: userSolves.completedAt,
        durationMs: userSolves.durationMs,
        hints: userSolves.hints,
      })
      .from(userSolves)
      .where(eq(userSolves.userId, userId))
      .orderBy(desc(userSolves.completedAt))
      .limit(RECENT_SOLVES),
  ]);
  return {
    stats: {
      total: totals[0]?.total ?? 0,
      thisWeek: totals[0]?.thisWeek ?? 0,
      currentStreak: streaks[0]?.current ?? 0,
      longestStreak: streaks[0]?.longest ?? 0,
    },
    charts,
    categories,
    recent,
  };
}
