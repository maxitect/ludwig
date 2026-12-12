import { env } from "@/env";
import { authBaseURL } from "@/lib/auth";
import { emailOrigin } from "@/lib/email/origin";
import { runAccountRetention } from "@/lib/data/account-retention";
import { runAnalyticsRetention } from "@/lib/data/analytics";
import { importWebAnalytics } from "@/lib/data/web-analytics";
import { runTrailPosts } from "@/lib/bluesky/trail-posts";
import { runFavouriteDigest } from "@/lib/email/dispatch";
import { runTrailReminders } from "@/lib/email/trail-reminder";
import { isCronAuthorised, isCronSkippedOnPreview } from "@/utils/cron-auth";

export const maxDuration = 300;

/** Runs the favourites digest, then the trail reminder, then the trail's morning posts, then the analytics rollup and retention, then expired sessions and stale counters, then the Web Analytics import. Each is isolated from the others: a failure in one is logged and never stops or fails another. */
export async function GET(request: Request) {
  if (!isCronAuthorised(request)) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (isCronSkippedOnPreview()) return Response.json({ skipped: "preview" });
  const baseUrl = emailOrigin(
    authBaseURL ?? new URL(request.url).origin,
    env.VERCEL_ENV,
  );
  const [digest] = await Promise.allSettled([runFavouriteDigest(baseUrl)]);
  const [trailReminder] = await Promise.allSettled([
    runTrailReminders(baseUrl),
  ]);
  if (trailReminder.status === "rejected") {
    console.error("[email] trail reminder run failed", trailReminder.reason);
  }
  const [trailPosts] = await Promise.allSettled([runTrailPosts("morning")]);
  if (trailPosts.status === "rejected") {
    console.error("[trail-posts] run failed", trailPosts.reason);
  }
  const [analytics] = await Promise.allSettled([runAnalyticsRetention()]);
  if (analytics.status === "rejected") {
    console.error("[analytics] retention failed", analytics.reason);
  }
  const [accounts] = await Promise.allSettled([runAccountRetention()]);
  if (accounts.status === "rejected") {
    console.error("[account] retention failed", accounts.reason);
  }
  const [webAnalytics] = await Promise.allSettled([importWebAnalytics()]);
  if (webAnalytics.status === "rejected") {
    console.error("[web-analytics] import failed", webAnalytics.reason);
  }
  if (digest.status === "rejected") throw digest.reason;
  return Response.json({
    ...digest.value,
    trailReminder:
      trailReminder.status === "fulfilled"
        ? trailReminder.value
        : { error: "failed" },
    trailPosts:
      trailPosts.status === "fulfilled" ? trailPosts.value : { error: "failed" },
    analytics:
      analytics.status === "fulfilled" ? analytics.value : { error: "failed" },
    accounts:
      accounts.status === "fulfilled" ? accounts.value : { error: "failed" },
    webAnalytics:
      webAnalytics.status === "fulfilled"
        ? webAnalytics.value
        : { error: "failed" },
  });
}
