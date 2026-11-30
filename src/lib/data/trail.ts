import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isTeaserVisible, TRAIL_VOLUME } from "@/config/trail";
import { db } from "@/db";
import { env } from "@/env";
import { londonDate } from "@/utils/london-time";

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
 * everyone with the other shared reads, so `released` can lag London midnight by up to an hour.
 * The caller must not show an unreleased step's title.
 */
export async function getTrailSteps() {
  "use cache";
  cacheTag("puzzles");
  cacheLife("hours");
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

/** London's date, cached on the steps' tag and profile so the two refresh together and the page can prerender. */
export async function getTrailToday() {
  "use cache";
  cacheTag("puzzles");
  cacheLife("hours");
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
