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
 * until then it lasts until London midnight, like the steps the card counts.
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
 * The trail's steps in order, released or not, with each one's London release day. Cached for
 * everyone until London midnight, when the next step opens. A prerender that holds this answer can
 * outlive that midnight, so read it at request time or through `getTrailLanding`.
 * The caller must not show an unreleased step's title.
 */
export async function getTrailSteps() {
  "use cache";
  cacheTag("puzzles");
  cacheLife(untilLondonMidnight(new Date()));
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
  const now = new Date();
  return (volume?.puzzles ?? []).flatMap(
    ({ volumePosition, publishedAt, ...step }) =>
      volumePosition === null
        ? []
        : [
            {
              ...step,
              position: volumePosition,
              opens: publishedAt ? londonDate(publishedAt) : null,
              released: publishedAt !== null && publishedAt <= now,
            },
          ],
  );
}

/** London's date, cached on the steps' tag and profile so the two refresh together. */
export async function getTrailToday() {
  "use cache";
  cacheTag("puzzles");
  cacheLife(untilLondonMidnight(new Date()));
  return londonDate(new Date());
}

/**
 * Everything the landing shows, as an entry no other surface creates. The landing is prerendered, and a
 * page rebuilt from an older entry would keep that entry's full life and run past London midnight.
 */
export async function getTrailLanding() {
  "use cache";
  cacheTag("puzzles");
  cacheLife(untilLondonMidnight(new Date()));
  const [steps, today, facts] = await Promise.all([
    getTrailSteps(),
    getTrailToday(),
    getTrailFacts(),
  ]);
  return { steps, today, facts };
}

/** The only columns the facts read selects: the sentence and the step it belongs to. Never an elimination. */
export const TRAIL_FACT_COLUMNS = {
  sourcePuzzleId: true,
  sentence: true,
} as const;

/**
 * The fact sentence of every step of the trail that has one, by the step's puzzle id. The lock is soft and
 * signed-out progress is local, so any visitor may read these; callers pass on only the facts of steps they
 * show. Never selects what a fact eliminates.
 */
export async function getTrailFacts() {
  "use cache";
  cacheTag("puzzles");
  cacheLife("hours");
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
