"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { TRAIL_ADDRESS_LIMIT, TRAIL_IP_LIMIT } from "@/config/trail";
import { authBaseURL } from "@/lib/auth";
import { takeRateLimit } from "@/lib/data/rate-limit";
import {
  confirmTrailReminder,
  ensureTrailReminder,
} from "@/lib/data/trail-reminders";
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

const hash = (value: string) =>
  createHash("sha256").update(value).digest("base64url");

async function requestOrigin() {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  return {
    client: forwarded || requestHeaders.get("x-real-ip") || "unknown",
    baseUrl:
      authBaseURL ??
      requestHeaders.get("origin") ??
      `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${host}`,
  };
}

/** Public: no account is needed. Every valid address gets the same reply, so the form never reveals whether it is new, pending, confirmed or registered. */
export async function requestTrailReminder(
  _prev: TrailReminderState,
  formData: FormData,
): Promise<TrailReminderState> {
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
  const { client, baseUrl } = await requestOrigin();
  if (!(await takeRateLimit(`trail-reminder:ip:${hash(client)}`, TRAIL_IP_LIMIT))) {
    return { status: "limited", email };
  }
  const reminder = await ensureTrailReminder(email);
  const mayEmail =
    !reminder.confirmed &&
    (await takeRateLimit(
      `trail-reminder:address:${hash(email)}`,
      TRAIL_ADDRESS_LIMIT,
    ));
  if (mayEmail) {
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
