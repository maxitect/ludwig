"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteDailySubscriber } from "@/lib/data/daily-subscribers";
import { clearNotification } from "@/lib/data/notifications";
import { deleteTrailReminder } from "@/lib/data/trail-reminders";
import { readUnsubscribeToken } from "@/lib/email/unsubscribe";

const unsubscribeSchema = z.object({ token: z.string() });

/** The signed token is the credential, so this works signed out. A deleted user gets the same answer as a live one. */
export async function unsubscribe(formData: FormData) {
  const parsed = unsubscribeSchema.safeParse(Object.fromEntries(formData));
  const token = parsed.success ? readUnsubscribeToken(parsed.data.token) : null;
  if (!token) redirect("/unsubscribe");
  if (token.kind === "trail") await deleteTrailReminder(token.userId);
  else if (token.kind === "daily") await deleteDailySubscriber(token.userId);
  else await clearNotification(token.userId, token.kind);
  redirect("/unsubscribed");
}
