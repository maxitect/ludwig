import "server-only";
import {
  currentAirDate,
  stepReleaseDate,
  TRAIL_LIMIT_PREFIX,
} from "@/config/trail";
import { clearRateLimits } from "@/lib/data/rate-limit";
import {
  deleteAllTrailReminders,
  deleteStaleUnconfirmedTrailReminders,
  markTrailReminded,
  selectTrailRemindersDue,
} from "@/lib/data/trail-reminders";
import { sendEmail } from "@/lib/email/send";
import { trailReminder } from "@/lib/email/templates/trail-reminder";
import { unsubscribeUrl } from "@/lib/email/unsubscribe";
import { reportJobError } from "@/lib/sentry/report";
import { addDays, londonDate } from "@/utils/london-time";

export const KEEP_AFTER_AIR_DAYS = 14;
export const PENDING_EXPIRY_DAYS = 7;

export type TrailReminderSummary = {
  eligible: number;
  sent: number;
  failed: number;
  deleted: number;
};

/**
 * Called by the daily digest cron. Deletes unconfirmed addresses older than a week, and from 14 days after the
 * air date every address and the form's limiter rows. From step 1's release date (London) it sends each confirmed address one email and
 * records it, so a repeat run sends nothing. A failed send is left unrecorded and retried by the next run.
 */
export async function runTrailReminders(
  baseUrl: string,
  now = new Date(),
  airDate = currentAirDate(),
): Promise<TrailReminderSummary> {
  const today = londonDate(now);
  const summary = { eligible: 0, sent: 0, failed: 0, deleted: 0 };
  if (today >= addDays(airDate, KEEP_AFTER_AIR_DAYS)) {
    summary.deleted = await deleteAllTrailReminders();
    await clearRateLimits(TRAIL_LIMIT_PREFIX);
    return summary;
  }
  summary.deleted = await deleteStaleUnconfirmedTrailReminders(
    new Date(now.getTime() - PENDING_EXPIRY_DAYS * 86_400_000),
  );
  if (today < stepReleaseDate(1, airDate)) return summary;
  const due = await selectTrailRemindersDue();
  summary.eligible = due.length;
  for (const reminder of due) {
    try {
      await sendEmail({
        to: reminder.email,
        ...trailReminder({
          url: `${baseUrl}/snowed-in`,
          unsubscribeUrl: unsubscribeUrl(baseUrl, reminder.id, "trail"),
        }),
      });
      await markTrailReminded(reminder.id, now);
      summary.sent += 1;
    } catch (error) {
      console.error("[email] trail reminder failed");
      reportJobError("trail-reminder", error);
      summary.failed += 1;
    }
  }
  return summary;
}
