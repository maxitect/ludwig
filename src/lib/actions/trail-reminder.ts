"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import {
  TRAIL_ADDRESS_LIMIT,
  TRAIL_IP_LIMIT,
  TRAIL_LIMIT_PREFIX,
} from "@/config/trail";
import { OUTAGE_FORM } from "@/config/outage";
import { env } from "@/env";
import { unlessDatabaseDown } from "@/lib/data/database-down";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { limitKey, requestOrigin } from "@/lib/form-request";
import {
  confirmTrailReminder,
  ensureTrailReminder,
} from "@/lib/data/trail-reminders";
import { emailOrigin } from "@/lib/email/origin";
import { sendEmail } from "@/lib/email/send";
import { trailReminderConfirm } from "@/lib/email/templates/trail-reminder-confirm";
import {
  readTrailConfirmToken,
  trailConfirmUrl,
} from "@/lib/email/trail-confirm";
import { unsubscribeUrl } from "@/lib/email/unsubscribe";
import { trailReminderSchema } from "@/lib/forms/trail-reminder";

export type TrailReminderState = {
  status: "idle" | "sent" | "invalid" | "limited";
  error?: string;
  email?: string;
};

/** Public: no account is needed. Every valid address gets the same reply after the same queries, so neither the reply nor its timing reveals whether the address is new, pending, confirmed or registered. */
export async function requestTrailReminder(
  _prev: TrailReminderState,
  formData: FormData,
): Promise<TrailReminderState> {
  return unlessDatabaseDown(() => remind(formData), {
    status: "invalid",
    error: OUTAGE_FORM,
    email: String(formData.get("email") ?? ""),
  } as const);
}

async function remind(formData: FormData): Promise<TrailReminderState> {
  const parsed = trailReminderSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return {
      status: "invalid",
      error: z.flattenError(parsed.error).fieldErrors.email?.[0],
      email: String(formData.get("email") ?? ""),
    };
  }
  const { email } = parsed.data;
  const { client, origin } = await requestOrigin();
  const baseUrl = emailOrigin(origin, env.VERCEL_ENV);
  if (!(await takeRateLimit(limitKey(TRAIL_LIMIT_PREFIX, "ip", client), TRAIL_IP_LIMIT))) {
    return { status: "limited", email };
  }
  const reminder = await ensureTrailReminder(email);
  const withinDay = await takeRateLimit(
    limitKey(TRAIL_LIMIT_PREFIX, "address", email),
    TRAIL_ADDRESS_LIMIT,
  );
  if (withinDay && !reminder.confirmed) {
    after(async () => {
      try {
        await sendEmail({
          to: email,
          ...trailReminderConfirm({
            url: trailConfirmUrl(baseUrl, reminder.id),
            unsubscribeUrl: unsubscribeUrl(baseUrl, reminder.id, "trail"),
          }),
        });
      } catch {
        console.error("[email] trail reminder confirmation failed");
      }
    });
  }
  return { status: "sent", email };
}

const confirmSchema = z.object({ token: z.string() });

/** The signed token is the credential, so this works signed out. Only this POST confirms; opening the link does not. */
export async function confirmReminder(formData: FormData) {
  const parsed = confirmSchema.safeParse(Object.fromEntries(formData));
  const id = parsed.success ? readTrailConfirmToken(parsed.data.token) : null;
  if (!id || !(await confirmTrailReminder(id))) redirect("/snowed-in/confirm");
  redirect("/snowed-in/confirm?done=1");
}
