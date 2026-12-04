import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { TRAIL_STEPS } from "@/config/trail";
import { userSolves, userStreaks } from "@/db/schema";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getDeskCharts } from "@/lib/data/desk-charts";
import { getDeskDrawers } from "@/lib/data/desk-drawers";
import { attemptsWithSavedState } from "@/lib/data/saved-state";
import { getFavouriteShelf } from "@/lib/data/favourites";
import { isPublished } from "@/lib/data/puzzles";
import { getRecommendations } from "@/lib/data/recommendations";
import { getTrailSteps, isTrailCardOver, isTrailTeaserOpen } from "@/lib/data/trail";
import { requireUser } from "@/lib/data/user";
import { getWeeklySchedule } from "@/lib/data/weekly";
import { londonDate, londonMidnight, londonWeekStart } from "@/utils/london-time";

const CONTINUE_LIMIT = 8;

/**
 * The Snowed-In Case's file on the Desk: how many steps are out, how many of them the player has solved, and whether
 * the last (the accusation) is among them. Null while the trail's card is not shown. Two counts and a flag, never a
 * title, slug or fact: an unreleased step and the closing text stay on the server.
 */
export async function getDeskTrail() {
  if (!(await isTrailTeaserOpen()) || (await isTrailCardOver())) return null;
  const steps = await getTrailSteps();
  const solved = await getSolvedPuzzleIds(steps.map(({ id }) => id));
  return {
    released: steps.filter(({ released }) => released).length,
    solved: steps.filter(({ id }) => solved.has(id)).length,
    closed: steps.some(({ id, position }) => position === TRAIL_STEPS && solved.has(id)),
  };
}

/**
 * Everything the signed-in home shows. Reads the session itself, so it is never cached across users.
 * Continue is one query: the unfinished attempts whose id appears in any type's attempt root table.
 */
export async function getDesk() {
  const { id: userId, name } = await requireUser();
  const now = new Date();
  const today = londonDate(now);
  const weekStart = londonWeekStart(now);

  const [continuing, favourites, todays, weeks, totals, streaks, charts, recommended, drawers, trail] = await Promise.all([
    db.query.attempts.findMany({
      where: {
        userId,
        completedAt: { isNull: true },
        RAW: (attempt) =>
          sql`${attempt.id} in (${attemptsWithSavedState})`,
      },
      columns: { lastSavedAt: true },
      orderBy: { lastSavedAt: "desc" },
      limit: CONTINUE_LIMIT,
      with: {
        puzzle: {
          columns: { id: true, typeKey: true, slug: true, title: true, difficulty: true },
          with: { type: { columns: { name: true } } },
        },
      },
    }),
    getFavouriteShelf(userId),
    db.query.puzzles.findMany({
      where: {
        RAW: isPublished,
        OR: [
          { daily: { date: today } },
          { gearDaily: { date: today } },
        ],
      },
      columns: {
        id: true,
        typeKey: true,
        slug: true,
        title: true,
        difficulty: true,
      },
      orderBy: { typeKey: "asc" },
      with: { type: { columns: { name: true } } },
    }),
    getWeeklySchedule(weekStart),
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
    getDeskCharts(userId, today, weekStart),
    getRecommendations(),
    getDeskDrawers(userId),
    getDeskTrail(),
  ]);

  const pair =
    weeks.find((week) => week.weekStart === weekStart)?.puzzles ?? [];
  const solvedIds = await getSolvedPuzzleIds([
    ...todays.map(({ id }) => id),
    ...pair.map(({ id }) => id),
  ]);
  const withSolved = <T extends { id: string }>(puzzle: T) => ({
    ...puzzle,
    solved: solvedIds.has(puzzle.id),
  });

  return {
    name,
    continuing,
    favourites,
    today: todays.map(withSolved),
    week: pair.map(withSolved),
    stats: {
      total: totals[0]?.total ?? 0,
      thisWeek: totals[0]?.thisWeek ?? 0,
      currentStreak: streaks[0]?.current ?? 0,
      longestStreak: streaks[0]?.longest ?? 0,
    },
    charts,
    recommended,
    drawers,
    trail,
  };
}
