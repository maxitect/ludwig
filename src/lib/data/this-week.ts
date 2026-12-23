import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isNewlyPublished } from "@/config/new-puzzles";
import { isCardWindowOver, isTeaserVisible, TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import { env } from "@/env";
import {
  londonDate,
  londonMidnight,
  londonWeekStart,
  untilLondonMidnight,
} from "@/utils/london-time";
import { isListed } from "./puzzles";
import { getWeeklySchedule } from "./weekly";

/**
 * What has been released since Monday (London), up to now: the dailies by day, newest first; the puzzles
 * newly added to the Collection; and the trail's open steps while its card is on the Desk. Nothing dated
 * after today is returned. Cached for everyone until London midnight, so a midnight release shows at once.
 */
export async function getWeekReleases() {
  "use cache";
  cacheLife(untilLondonMidnight(new Date()));
  cacheTag("puzzles");
  const now = new Date();
  const today = londonDate(now);
  const weekStart = londonWeekStart(now);
  const since = londonMidnight(weekStart);
  const thisWeek = { gte: weekStart, lte: today };

  const rows = await db.query.puzzles.findMany({
    where: {
      RAW: isListed,
      OR: [
        { daily: { date: thisWeek } },
        { gearDaily: { date: thisWeek } },
        { publishedAt: { gte: since } },
        { volume: { slug: TRAIL_VOLUME } },
      ],
    },
    columns: {
      id: true,
      typeKey: true,
      slug: true,
      title: true,
      difficulty: true,
      publishedAt: true,
      volumePosition: true,
    },
    orderBy: { typeKey: "asc", title: "asc" },
    with: {
      type: { columns: { name: true } },
      volume: { columns: { slug: true } },
      daily: { columns: { date: true } },
      gearDaily: { columns: { date: true } },
    },
  });
  // The query's own publish test reads the database clock; this one holds the same line on ours.
  const released = rows.filter(
    ({ publishedAt }) => publishedAt !== null && publishedAt <= now,
  );

  const dailies = released.flatMap((puzzle) => {
    const date = puzzle.daily?.date ?? puzzle.gearDaily?.date;
    return date && date >= weekStart && date <= today ? [{ ...puzzle, date }] : [];
  });
  const days = [...Map.groupBy(dailies, ({ date }) => date)]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, puzzles]) => ({ date, puzzles }));

  const added = released.filter(
    ({ publishedAt, daily, gearDaily, volume }) =>
      !daily &&
      !gearDaily &&
      volume?.slug !== TRAIL_VOLUME &&
      publishedAt! >= since &&
      isNewlyPublished(publishedAt, now),
  );

  const trailRunning =
    isTeaserVisible(env.VERCEL_ENV, now) && !isCardWindowOver(today);
  const trail = trailRunning
    ? released
        .filter(({ volume }) => volume?.slug === TRAIL_VOLUME)
        .sort((a, b) => a.volumePosition! - b.volumePosition!)
    : [];

  return { today, weekStart, days, added, trail };
}

/** The solve paths of today's dailies and the week's pair, each once. */
export async function getWeekSetPaths() {
  const { today, weekStart, days } = await getWeekReleases();
  const weeks = await getWeeklySchedule(weekStart);
  const puzzles = [
    ...(days.find(({ date }) => date === today)?.puzzles ?? []),
    ...(weeks.find((week) => week.weekStart === weekStart)?.puzzles ?? []),
  ];
  return [...new Set(puzzles.map(({ typeKey, slug }) => `/puzzles/${typeKey}/${slug}`))];
}
