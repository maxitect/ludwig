import "server-only";
import { DAILY_EMAIL_MAX_SENDS, DAILY_EMAIL_PENDING_DAYS } from "@/config/daily-email";
import {
  deleteStaleUnconfirmedSubscribers,
  markDailySubscriberSent,
  selectDailySubscribersDue,
} from "@/lib/data/daily-subscribers";
import { getDailies } from "@/lib/data/notifications";
import { dailySignUpPath } from "@/lib/email/daily-confirm";
import { sendEmail } from "@/lib/email/send";
import { morningPuzzles } from "@/lib/email/templates/morning-puzzles";
import { oneClickUrl, unsubscribeUrl } from "@/lib/email/unsubscribe";
import { reportJobError } from "@/lib/sentry/report";
import { londonDate } from "@/utils/london-time";

/**
 * Called by the daily digest cron. Deletes addresses left unconfirmed for a week, then sends each confirmed address the
 * day's dailies once a London day. A failed send is left unrecorded and retried by the next run, and one sent but not
 * recorded is not sent again, as its key is the day's. It runs after the digest and stops at `DAILY_EMAIL_MAX_SENDS`,
 * so a long list takes neither the digest's emails nor the evening's; those left out are first the next morning.
 */
export async function runDailySubscribers(baseUrl: string, now = new Date()) {
  const summary = { eligible: 0, sent: 0, failed: 0, deleted: 0 };
  summary.deleted = await deleteStaleUnconfirmedSubscribers(
    new Date(now.getTime() - DAILY_EMAIL_PENDING_DAYS * 86_400_000),
  );
  const due = await selectDailySubscribersDue(now);
  summary.eligible = due.length;
  if (due.length === 0) return summary;
  const today = londonDate(now);
  const dailies = (await getDailies(today)).map(({ typeName, title, typeKey, slug }) => ({
    typeName,
    title,
    url: `${baseUrl}/puzzles/${typeKey}/${slug}`,
  }));
  if (dailies.length === 0) {
    reportJobError("daily-email", new Error(`no dailies for ${today}`));
    return summary;
  }
  if (due.length > DAILY_EMAIL_MAX_SENDS) {
    reportJobError("daily-email", new Error(`${due.length - DAILY_EMAIL_MAX_SENDS} addresses over the daily limit`));
  }
  for (const subscriber of due.slice(0, DAILY_EMAIL_MAX_SENDS)) {
    try {
      await sendEmail({
        to: subscriber.email,
        ...morningPuzzles({
          dailies,
          url: `${baseUrl}/puzzles`,
          signUpUrl: `${baseUrl}${dailySignUpPath(subscriber.id)}`,
          unsubscribeUrl: unsubscribeUrl(baseUrl, subscriber.id, "daily"),
        }),
        oneClickUrl: oneClickUrl(baseUrl, subscriber.id, "daily"),
        idempotencyKey: `daily-email/${subscriber.id}/${today}`,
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
