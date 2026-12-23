import "server-only";
import { stopDailyEmail } from "@/lib/data/daily-subscribers";
import { clearNotification } from "@/lib/data/notifications";
import { deleteTrailReminder } from "@/lib/data/trail-reminders";
import { readUnsubscribeToken } from "./unsubscribe";

/** Stops the emails a signed link names, and says whether the link was good. The token is the credential. */
export async function stopEmail(token: string) {
  const subject = readUnsubscribeToken(token);
  if (!subject) return false;
  if (subject.kind === "trail") await deleteTrailReminder(subject.userId);
  else if (subject.kind === "daily") await stopDailyEmail(subject.userId);
  else await clearNotification(subject.userId, subject.kind);
  return true;
}
