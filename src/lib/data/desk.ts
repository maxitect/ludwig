import "server-only";
import { eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { TRAIL_STEPS } from "@/config/trail";
import { userSolves, userStreaks } from "@/db/schema";
import { getSolvedPuzzleIds } from "@/lib/data/attempts";
import { getDeskDrawers } from "@/lib/data/desk-drawers";
import { attemptsWithSavedState } from "@/lib/data/saved-state";
import { getFavouriteShelf } from "@/lib/data/favourites";
import { isPublished } from "@/lib/data/puzzles";
import { getRecommendations } from "@/lib/data/recommendations";
import { getWeekReleases } from "@/lib/data/this-week";
import { getTrailSteps, isTrailCardOver, isTrailTeaserOpen } from "@/lib/data/trail";
import { requireUser } from "@/lib/data/user";
import { getWeeklySchedule } from "@/lib/data/weekly";
import { londonDate, londonWeekStart } from "@/utils/london-time";
import { weekPile } from "@/utils/week-pile";

const CONTINUE_LIMIT = 8;

/**
 * The Snowed-In Case's file on the Desk: how many steps are out, how many of them the player has solved, and whether
 * the last (the accusation) is among them. Null while the trail's card is not shown. Two counts and a flag, never a
 * title, slug or fact: an unreleased step and the closing text stay on the server.
 */
export async function getDeskTrail() {
  if (!(await isTrailTeaserOpen()) || (await isTrailCardOver())) return null;
  const steps = await getTrailSteps(londonDate(new Date()));
  const solved = await getSolvedPuzzleIds(steps.map(({ id }) => id));
  return {
    released: steps.filter(({ released }) => released).length,
    solved: steps.filter(({ id }) => solved.has(id)).length,
    closed: steps.some(({ id, position }) => position === TRAIL_STEPS && solved.has(id)),
  };
}

/**
 * Everything the signed-in home shows. Reads the session itself, so it is never cached across users.
 * Continue is one query: the unfinished attempts whose id appears in any type's attempt root table. Deduplicated per
 * request, as the shared stage's hero and the Desk page's shelves both read it.
 */
export const getDesk = cache(async () => {
  const { id: userId, name } = await requireUser();
  const now = new Date();
  const today = londonDate(now);
  const weekStart = londonWeekStart(now);

  const [continuing, favourites, todays, weeks, totals, streaks, recommended, drawers, trail, settings, releases] = await Promise.all([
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
      .select({ total: sql<number>`count(*)::integer` })
      .from(userSolves)
      .where(eq(userSolves.userId, userId)),
    db
      .select({ current: userStreaks.currentStreak })
      .from(userStreaks)
      .where(eq(userStreaks.userId, userId)),
    getRecommendations(),
    getDeskDrawers(userId),
    getDeskTrail(),
    db.query.userSettings.findFirst({ where: { userId }, columns: { notifyDigest: true } }),
    getWeekReleases(),
  ]);

  const pair =
    weeks.find((week) => week.weekStart === weekStart)?.puzzles ?? [];
  const solvedIds = await getSolvedPuzzleIds([
    ...todays.map(({ id }) => id),
    ...pair.map(({ id }) => id),
    ...releases.added.map(({ id }) => id),
    ...releases.days.flatMap(({ puzzles }) => puzzles.map(({ id }) => id)),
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
    week: weekPile(pair, releases, {
      today,
      weekStart,
      inToday: new Set(todays.map(({ id }) => id)),
      solved: solvedIds,
    }),
    stats: {
      total: totals[0]?.total ?? 0,
      currentStreak: streaks[0]?.current ?? 0,
    },
    recommended,
    drawers,
    trail,
    notifyDigest: settings?.notifyDigest ?? false,
  };
});
