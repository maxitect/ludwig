import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  isCardWindowOver,
  isTeaserVisible,
  TRAIL_VOLUME,
} from "@/config/trail";
import { db } from "@/db";
import { env } from "@/env";
import { checkPuzzleAnswer } from "@/lib/data/puzzles";
import { londonDate, untilLondonMidnight } from "@/utils/london-time";

/**
 * Whether the teaser is public, for the nav, the cards and the sitemap. The answer is the same for every
 * visitor. Once it is open it never closes again, so that answer takes the `max` profile and the header adds
 * no hourly regeneration to pages that have none. Before the date it stays on `hours`, never shorter: a short
 * cache here would make every page that shows the nav regenerate each minute.
 */
export async function isTrailTeaserOpen() {
  "use cache";
  cacheTag("puzzles");
  const open = isTeaserVisible(env.VERCEL_ENV, new Date());
  if (open) cacheLife("max");
  else cacheLife("hours");
  return open;
}

/** The same answer for the teaser page itself, whose 404 before the date uses the short `unpublished` profile so it cannot stay pinned. */
export async function isTrailTeaserPublished() {
  "use cache";
  cacheTag("puzzles");
  const open = isTeaserVisible(env.VERCEL_ENV, new Date());
  if (open) cacheLife("max");
  else cacheLife("unpublished");
  return open;
}

/**
 * Whether the home and Desk cards have gone. Once over it stays over, so that answer takes the `max` profile;
 * until then it lasts until London midnight.
 */
export async function isTrailCardOver() {
  "use cache";
  cacheTag("puzzles");
  const now = new Date();
  const over = isCardWindowOver(londonDate(now));
  if (over) cacheLife("max");
  else cacheLife(untilLondonMidnight(now));
  return over;
}

/** The only columns the trail read selects: no payload, no subtype table and nothing marked (S). */
export const TRAIL_STEP_COLUMNS = {
  id: true,
  typeKey: true,
  slug: true,
  title: true,
  volumePosition: true,
  publishedAt: true,
} as const;

/**
 * The trail's steps in order, released or not, as they stand on the London day `today`. The day is part of the
 * cache key, so a caller that takes it from the clock at request time never gets yesterday's answer, and on the
 * day a prerendered shell holds, it gets the shell's without a query.
 * The caller must not show an unreleased step's title.
 */
export async function getTrailSteps(today: string) {
  "use cache";
  cacheTag("puzzles");
  cacheLife("days");
  const volume = await db.query.volumes.findFirst({
    where: { slug: TRAIL_VOLUME },
    columns: { id: true },
    with: {
      puzzles: {
        columns: TRAIL_STEP_COLUMNS,
        orderBy: { volumePosition: "asc" },
      },
    },
  });
  return (volume?.puzzles ?? []).flatMap(
    ({ volumePosition, publishedAt, ...step }) => {
      if (volumePosition === null) return [];
      const opens = publishedAt ? londonDate(publishedAt) : null;
      return [
        {
          ...step,
          position: volumePosition,
          opens,
          released: opens !== null && opens <= today,
        },
      ];
    },
  );
}

/**
 * London's date for a prerendered shell. The shell can outlive midnight (Vercel serves an expired page once more
 * while it rebuilds), so whatever depends on the day is rendered again at request time with the clock's date.
 */
export async function getTrailToday() {
  "use cache";
  cacheTag("puzzles");
  cacheLife(untilLondonMidnight(new Date()));
  return londonDate(new Date());
}

/** The only columns the facts read selects: the sentence and the step it belongs to. Never an elimination. */
export const TRAIL_FACT_COLUMNS = {
  sourcePuzzleId: true,
  sentence: true,
} as const;

/**
 * The fact sentence of every step of the trail that has one, by the step's puzzle id. The lock is soft and
 * signed-out progress is local, so any visitor may read these; callers pass on only the facts of steps they
 * show. Never selects what a fact eliminates. Cached for a day, so it does not make the landing rebuild hourly.
 */
export async function getTrailFacts() {
  "use cache";
  cacheTag("puzzles");
  cacheLife("days");
  const facts = await db.query.accusationFacts.findMany({
    columns: TRAIL_FACT_COLUMNS,
    where: { source: { volume: { slug: TRAIL_VOLUME } } },
    orderBy: { position: "asc" },
  });
  return Object.fromEntries(
    facts.map(({ sourcePuzzleId, sentence }) => [sourcePuzzleId, sentence]),
  );
}

/**
 * Shown on the landing, beside the Solved stamp, once step 7 is solved. It names the answer, so it stays in
 * this server-only module: the landing gets it from the account's solved steps or from `getCaseClosing`.
 */
export const CASE_CLOSED =
  "Case closed. You named Dr Nell Maddox, the old service lift and the hour between eleven and midnight, and you were right. The facts are in the case file, and the summing-up is on the accusation. Thank you for playing.";

/**
 * The closing text for a signed-out player, whose solved steps the server cannot see: only when `puzzleId`
 * is the trail's published accusation and `answer` is right, checked against the solution like any answer.
 */
export async function getCaseClosing(puzzleId: string, answer: unknown) {
  const step = await db.query.puzzles.findFirst({
    where: {
      id: puzzleId,
      typeKey: "accusation",
      publishedAt: { lte: new Date() },
      volume: { slug: TRAIL_VOLUME },
    },
    columns: { id: true, typeKey: true },
  });
  if (!step) return null;
  const { correct } = await checkPuzzleAnswer(step.typeKey, step.id, answer);
  return correct ? CASE_CLOSED : null;
}
