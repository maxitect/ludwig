import { env } from "@/env";
import { authBaseURL } from "@/lib/auth";
import { emailOrigin } from "@/lib/email/origin";
import { runTrailPosts } from "@/lib/bluesky/trail-posts";
import { runStreakNudge } from "@/lib/email/dispatch";
import { isCronAuthorised, isCronSkippedOnPreview } from "@/utils/cron-auth";

export const maxDuration = 300;

/** Runs the streak nudge, then the trail's evening posts. Each is isolated from the other: a failure in one is logged and never stops or fails the other. */
export async function GET(request: Request) {
  if (!isCronAuthorised(request)) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (isCronSkippedOnPreview()) return Response.json({ skipped: "preview" });
  const [nudge] = await Promise.allSettled([
    runStreakNudge(
      emailOrigin(
        authBaseURL ?? new URL(request.url).origin,
        env.VERCEL_ENV,
      ),
    ),
  ]);
  const [trailPosts] = await Promise.allSettled([runTrailPosts("evening")]);
  if (trailPosts.status === "rejected") {
    console.error("[trail-posts] run failed", trailPosts.reason);
  }
  if (nudge.status === "rejected") throw nudge.reason;
  return Response.json({
    ...nudge.value,
    trailPosts:
      trailPosts.status === "fulfilled" ? trailPosts.value : { error: "failed" },
  });
}
