import "server-only";
import { and, lt, notLike } from "drizzle-orm";
import { db } from "@/db";
import {
  cronRuns,
  feedback,
  rateLimit,
  session,
  verification,
} from "@/db/schema";
import { EVENTS_LIMIT_PREFIX } from "@/config/analytics";
import { LIMITER_RETENTION_HOURS } from "@/config/account";
import { CRON_RUN_RETENTION_DAYS } from "@/config/cron";
import { FEEDBACK_RETENTION_YEARS } from "@/config/feedback";
import { TRAIL_LIMIT_PREFIX } from "@/config/trail";

type Client = Pick<typeof db, "delete">;

/**
 * The 08:00 cron's account housekeeping. Better Auth removes an expired session or token only when it is presented
 * again, and the cookie lapses at the same moment, so lapsed rows (with their IP addresses) would stay for good.
 * Deletes expired sessions and verification rows, and Better Auth's and the account limiter's own counters a day
 * after their last request (their windows are minutes to an hour). Events' and the trail's counters have their own
 * retention. Cron run history and feedback older than their retention go here too.
 */
export async function runAccountRetention(client: Client = db) {
  const now = new Date();
  const sessions = await client
    .delete(session)
    .where(lt(session.expiresAt, now))
    .returning({ id: session.id });
  const verifications = await client
    .delete(verification)
    .where(lt(verification.expiresAt, now))
    .returning({ id: verification.id });
  const counters = await client
    .delete(rateLimit)
    .where(
      and(
        notLike(rateLimit.key, `${EVENTS_LIMIT_PREFIX}%`),
        notLike(rateLimit.key, `${TRAIL_LIMIT_PREFIX}%`),
        lt(rateLimit.lastRequest, now.getTime() - LIMITER_RETENTION_HOURS * 3_600_000),
      ),
    )
    .returning({ id: rateLimit.id });
  const runs = await client
    .delete(cronRuns)
    .where(lt(cronRuns.startedAt, new Date(now.getTime() - CRON_RUN_RETENTION_DAYS * 86_400_000)))
    .returning({ id: cronRuns.id });
  const feedbackCutoff = new Date(now);
  feedbackCutoff.setUTCFullYear(now.getUTCFullYear() - FEEDBACK_RETENTION_YEARS);
  const old = await client
    .delete(feedback)
    .where(lt(feedback.createdAt, feedbackCutoff))
    .returning({ id: feedback.id });
  return {
    sessionsDeleted: sessions.length,
    verificationsDeleted: verifications.length,
    countersDeleted: counters.length,
    cronRunsDeleted: runs.length,
    feedbackDeleted: old.length,
  };
}
