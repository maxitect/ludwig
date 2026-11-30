import { authBaseURL } from "@/lib/auth";
import { runFavouriteDigest } from "@/lib/email/dispatch";
import { runTrailReminders } from "@/lib/email/trail-reminder";
import { isCronAuthorised } from "@/utils/cron-auth";

export const maxDuration = 300;

/** Runs the favourites digest, then the trail reminder. Each is isolated from the other: a failure in one is logged and never stops or fails the other. */
export async function GET(request: Request) {
  if (!isCronAuthorised(request)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const baseUrl = authBaseURL ?? new URL(request.url).origin;
  const [digest] = await Promise.allSettled([runFavouriteDigest(baseUrl)]);
  const [trailReminder] = await Promise.allSettled([
    runTrailReminders(baseUrl),
  ]);
  if (trailReminder.status === "rejected") {
    console.error("[email] trail reminder run failed", trailReminder.reason);
  }
  if (digest.status === "rejected") throw digest.reason;
  return Response.json({
    ...digest.value,
    trailReminder:
      trailReminder.status === "fulfilled"
        ? trailReminder.value
        : { error: "failed" },
  });
}
