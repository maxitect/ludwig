import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isTeaserVisible } from "@/config/trail";
import { env } from "@/env";

/**
 * Whether the teaser is public, for the nav, the cards and the sitemap. The answer is the same for every
 * visitor and, like every shared read, is cached for hours, so these links can lag the teaser date by an hour.
 * It must stay on `hours`: a short cache here would make every page that shows the nav regenerate each minute.
 */
export async function isTrailTeaserOpen() {
  "use cache";
  cacheLife("hours");
  cacheTag("puzzles");
  return isTeaserVisible(env.VERCEL_ENV, new Date());
}

/** The same answer for the teaser page itself, whose 404 before the date uses the short `unpublished` profile so it cannot stay pinned. */
export async function isTrailTeaserPublished() {
  "use cache";
  cacheTag("puzzles");
  const open = isTeaserVisible(env.VERCEL_ENV, new Date());
  if (open) cacheLife("hours");
  else cacheLife("unpublished");
  return open;
}
