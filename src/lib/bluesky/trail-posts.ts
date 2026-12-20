import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { currentAirDate } from "@/config/trail";
import {
  dueTrailPosts,
  isTrailPostWindow,
  TRAIL_POST_CARD,
  type TrailPostRun,
} from "@/config/trail-posts";
import { env } from "@/env";
import { blueskyClient } from "@/lib/bluesky/client";
import { getTrailSteps } from "@/lib/data/trail";
import { reportJobError } from "@/lib/sentry/report";
import { londonDate } from "@/utils/london-time";

/** `/snowed-in`'s link-preview image; `next.config.ts` traces it into the cron functions. */
export const CARD_IMAGE = path.join(
  process.cwd(),
  "src/app/(app)/snowed-in/opengraph-image.png",
);

/** A card links here however the app view spells the query; the marker tells the posts apart. */
const TRAIL_POST_TAG_PATH = "/go/bsky-trail?";

export type TrailPostsSummary = {
  dryRun: boolean;
  due: number;
  posted: number;
  skipped: number;
  failed: number;
};

/** Production posts and sends unless `TRAIL_POSTS_DRY_RUN=1`; previews, development and CI only ever log. */
export function isTrailPostsDryRun(source: {
  VERCEL_ENV?: string;
  TRAIL_POSTS_DRY_RUN?: string;
}) {
  return source.VERCEL_ENV !== "production" || source.TRAIL_POSTS_DRY_RUN === "1";
}

/**
 * `released` in the cached steps can be up to a day stale, so a step counts as open from its London release date:
 * a trail step is published at London midnight (`stepPublishedAt`), so that date has begun only once it is out.
 */
async function postDue(
  posts: ReturnType<typeof dueTrailPosts>,
  today: string,
  dryRun: boolean,
  summary: TrailPostsSummary,
) {
  const steps = await getTrailSteps();
  const titled = posts.flatMap((post) => {
    const step = steps.find(({ position }) => position === post.step);
    if (!step?.opens || step.opens > today) {
      console.log(`[trail-posts] step ${post.step} not released yet; skipped`);
      summary.skipped += 1;
      return [];
    }
    return [{ ...post, text: post.text(step.title) }];
  });
  if (titled.length === 0) return;
  if (dryRun) {
    for (const post of titled) {
      console.log(
        `[trail-posts] dry run: would post (${post.date} ${post.run})\n${post.text}\ncard: ${TRAIL_POST_CARD.uri}`,
      );
    }
    return;
  }
  if (!env.BLUESKY_HANDLE || !env.BLUESKY_APP_PASSWORD) {
    throw new Error("BLUESKY_HANDLE or BLUESKY_APP_PASSWORD is not set");
  }
  const client = await blueskyClient(env.BLUESKY_HANDLE, env.BLUESKY_APP_PASSWORD);
  const recent = await client.recentPosts();
  const image = await readFile(CARD_IMAGE);
  for (const post of titled) {
    const already = recent.some(
      ({ text, link }) =>
        link?.includes(TRAIL_POST_TAG_PATH) && text.startsWith(post.marker),
    );
    if (already) {
      summary.skipped += 1;
      continue;
    }
    await client.post(post.text, { ...TRAIL_POST_CARD, image });
    console.log(`[trail-posts] posted ${post.marker} (${post.date} ${post.run})`);
    summary.posted += 1;
  }
}

/**
 * Called by both crons after their own work. From step 1's date to the air date (London) it posts the trail's due
 * posts to the site's Bluesky account, skipping any whose marker and tagged link are already among its recent posts.
 */
export async function runTrailPosts(
  run: TrailPostRun,
  now = new Date(),
  airDate = currentAirDate(),
): Promise<TrailPostsSummary> {
  const today = londonDate(now);
  const dryRun = isTrailPostsDryRun(env);
  const summary: TrailPostsSummary = {
    dryRun,
    due: 0,
    posted: 0,
    skipped: 0,
    failed: 0,
  };
  if (!isTrailPostWindow(today, airDate)) return summary;
  const due = dueTrailPosts(today, run, airDate);
  summary.due = due.length;
  try {
    await postDue(due, today, dryRun, summary);
  } catch (error) {
    console.error("[trail-posts] posting failed", error);
    reportJobError(`trail-posts-${run}`, error);
    summary.failed += 1;
  }
  return summary;
}
