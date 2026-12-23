import "server-only";
import { DAILY_EMAIL_PENDING_DAYS } from "@/config/daily-email";
import { FROM_DAILY_EMAIL } from "@/config/prompts";
import {
  deleteStaleUnconfirmedSubscribers,
  markDailySubscriberSent,
  selectDailySubscribersDue,
} from "@/lib/data/daily-subscribers";
import { getDailies } from "@/lib/data/notifications";
import { sendEmail } from "@/lib/email/send";
import { morningPuzzles } from "@/lib/email/templates/morning-puzzles";
import { unsubscribeUrl } from "@/lib/email/unsubscribe";
import { reportJobError } from "@/lib/sentry/report";
import { londonDate } from "@/utils/london-time";

/**
 * Called by the daily digest cron. Deletes addresses left unconfirmed for a week, then sends each confirmed address the
 * day's dailies once a London day. A failed send is left unrecorded and retried by the next run.
 */
export async function runDailySubscribers(baseUrl: string, now = new Date()) {
  const summary = { eligible: 0, sent: 0, failed: 0, deleted: 0 };
  summary.deleted = await deleteStaleUnconfirmedSubscribers(
    new Date(now.getTime() - DAILY_EMAIL_PENDING_DAYS * 86_400_000),
  );
  const due = await selectDailySubscribersDue(now);
  summary.eligible = due.length;
  if (due.length === 0) return summary;
  const dailies = (await getDailies(londonDate(now))).map(({ typeName, title, typeKey, slug }) => ({
    typeName,
    title,
    url: `${baseUrl}/puzzles/${typeKey}/${slug}`,
  }));
  if (dailies.length === 0) return summary;
  for (const subscriber of due) {
    try {
      await sendEmail({
        to: subscriber.email,
        ...morningPuzzles({
          dailies,
          url: `${baseUrl}/puzzles`,
          signUpUrl: `${baseUrl}/sign-up?from=${FROM_DAILY_EMAIL}`,
          unsubscribeUrl: unsubscribeUrl(baseUrl, subscriber.id, "daily"),
        }),
      });
      await markDailySubscriberSent(subscriber.id, now);
      summary.sent += 1;
    } catch (error) {
      console.error("[email] morning puzzles failed");
      reportJobError("daily-email", error);
      summary.failed += 1;
    }
  }
  return summary;
}
