import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/config/site";
import { env } from "@/env";
import { authBaseURL } from "@/lib/auth";
import { emailOrigin } from "@/lib/email/origin";
import { runAccountRetention } from "@/lib/data/account-retention";
import { runAnalyticsRetention } from "@/lib/data/analytics";
import { runCronJob } from "@/lib/data/cron-runs";
import { importSearchConsole } from "@/lib/data/search-console";
import { importWebAnalytics } from "@/lib/data/web-analytics";
import { runTrailPosts } from "@/lib/bluesky/trail-posts";
import { runDailySubscribers } from "@/lib/email/daily-subscribers";
import { runDailyDigest } from "@/lib/email/dispatch";
import { runTrailReminders } from "@/lib/email/trail-reminder";
import { flushErrors, reportJobError } from "@/lib/sentry/report";
import { isCronAuthorised, isCronSkippedOnPreview } from "@/utils/cron-auth";

export const maxDuration = 300;

/** The Search Console import starts nothing new this long after the route began, to finish inside `maxDuration`. */
const SEARCH_CUTOFF_MS = 240_000;

const sitemapPaths = async () => (await sitemap()).map(({ url }) => url.slice(SITE_URL.length));

/** Runs the daily digest, then the morning email to addresses without an account, then the trail reminder, then the trail's morning posts, then the analytics rollup and retention, then expired sessions and stale counters, then the Web Analytics import, then the Search Console import. Each is isolated from the others: a failure in one is logged and never stops or fails another. */
export async function GET(request: Request) {
  if (!isCronAuthorised(request)) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (isCronSkippedOnPreview()) return Response.json({ skipped: "preview" });
  const deadline = Date.now() + SEARCH_CUTOFF_MS;
  const baseUrl = emailOrigin(
    authBaseURL ?? new URL(request.url).origin,
    env.VERCEL_ENV,
  );
  const [digest] = await Promise.allSettled([
    runCronJob("daily-digest", () => runDailyDigest(baseUrl)),
  ]);
  if (digest.status === "rejected") {
    reportJobError("daily-digest", digest.reason);
  }
  const [dailyEmail] = await Promise.allSettled([
    runCronJob("daily-email", () => runDailySubscribers(baseUrl)),
  ]);
  if (dailyEmail.status === "rejected") {
    console.error("[email] morning puzzles run failed", dailyEmail.reason);
    reportJobError("daily-email", dailyEmail.reason);
  }
  const [trailReminder] = await Promise.allSettled([
    runCronJob("trail-reminder", () => runTrailReminders(baseUrl)),
  ]);
  if (trailReminder.status === "rejected") {
    console.error("[email] trail reminder run failed", trailReminder.reason);
    reportJobError("trail-reminder", trailReminder.reason);
  }
  const [trailPosts] = await Promise.allSettled([
    runCronJob("trail-posts-morning", () => runTrailPosts("morning")),
  ]);
  if (trailPosts.status === "rejected") {
    console.error("[trail-posts] run failed", trailPosts.reason);
    reportJobError("trail-posts-morning", trailPosts.reason);
  }
  const [analytics] = await Promise.allSettled([
    runCronJob("analytics-retention", () => runAnalyticsRetention()),
  ]);
  if (analytics.status === "rejected") {
    console.error("[analytics] retention failed", analytics.reason);
    reportJobError("analytics-retention", analytics.reason);
  }
  const [accounts] = await Promise.allSettled([
    runCronJob("account-retention", () => runAccountRetention()),
  ]);
  if (accounts.status === "rejected") {
    console.error("[account] retention failed", accounts.reason);
    reportJobError("account-retention", accounts.reason);
  }
  const [webAnalytics] = await Promise.allSettled([
    runCronJob("web-analytics-import", () => importWebAnalytics()),
  ]);
  if (webAnalytics.status === "rejected") {
    console.error("[web-analytics] import failed", webAnalytics.reason);
    reportJobError("web-analytics-import", webAnalytics.reason);
  }
  const [searchConsole] = await Promise.allSettled([
    runCronJob("search-console-import", () => importSearchConsole({ sitemapPaths, deadline })),
  ]);
  if (searchConsole.status === "rejected") {
    console.error("[search-console] import failed");
    reportJobError("search-console-import", new Error("search console import failed"));
  }
  await flushErrors();
  if (digest.status === "rejected") throw digest.reason;
  return Response.json({
    ...digest.value,
    dailyEmail:
      dailyEmail.status === "fulfilled" ? dailyEmail.value : { error: "failed" },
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
    searchConsole:
      searchConsole.status === "fulfilled" ? searchConsole.value : { error: "failed" },
  });
}
