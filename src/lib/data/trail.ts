import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isTeaserVisible } from "@/config/trail";
import { env } from "@/env";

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
