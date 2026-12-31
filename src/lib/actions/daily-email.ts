"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import {
  DAILY_EMAIL_ADDRESS_LIMIT,
  DAILY_EMAIL_IP_LIMIT,
  DAILY_EMAIL_LIMIT_PREFIX,
  DAILY_EMAIL_TOTAL_LIMIT,
} from "@/config/daily-email";
import { OUTAGE_FORM } from "@/config/outage";
import { env } from "@/env";
import { confirmDailySubscriber, ensureDailySubscriber } from "@/lib/data/daily-subscribers";
import { unlessDatabaseDown } from "@/lib/data/database-down";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { dailyConfirmUrl, readDailyConfirmToken } from "@/lib/email/daily-confirm";
import { emailOrigin } from "@/lib/email/origin";
import { sendEmail } from "@/lib/email/send";
import { dailyEmailConfirm } from "@/lib/email/templates/daily-email-confirm";
import { oneClickUrl, unsubscribeUrl } from "@/lib/email/unsubscribe";
import { limitKey, requestOrigin } from "@/lib/form-request";
import { dailyEmailSchema } from "@/lib/forms/daily-email";

export type DailyEmailState = {
  status: "idle" | "sent" | "invalid" | "limited";
  error?: string;
  email?: string;
};

/**
 * Public: no account is needed. The only email an unconfirmed address ever gets is this confirmation, at most one a
 * day. Every valid address gets the same reply after the same queries, so neither the reply nor its timing reveals
 * whether the address is new, pending, confirmed or registered.
 */
export async function requestDailyEmail(
  _prev: DailyEmailState,
  formData: FormData,
): Promise<DailyEmailState> {
  return unlessDatabaseDown(() => subscribe(formData), {
    status: "invalid",
    error: OUTAGE_FORM,
    email: String(formData.get("email") ?? ""),
  } as const);
}

async function subscribe(formData: FormData): Promise<DailyEmailState> {
  const parsed = dailyEmailSchema.safeParse({ email: formData.get("email") });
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
  if (!(await takeRateLimit(limitKey(DAILY_EMAIL_LIMIT_PREFIX, "ip", client), DAILY_EMAIL_IP_LIMIT))) {
    return { status: "limited", email };
  }
  // Before the address is looked at, so a full day says nothing about it.
  if (!(await takeRateLimit(`${DAILY_EMAIL_LIMIT_PREFIX}all`, DAILY_EMAIL_TOTAL_LIMIT))) {
    console.error("[email] the morning email form has reached its limit for the day");
    return { status: "limited", email };
  }
  const subscriber = await ensureDailySubscriber(email);
  const withinDay = await takeRateLimit(
    limitKey(DAILY_EMAIL_LIMIT_PREFIX, "address", email),
    DAILY_EMAIL_ADDRESS_LIMIT,
  );
  if (withinDay && !subscriber.confirmed) {
    after(async () => {
      try {
        await sendEmail({
          to: email,
          ...dailyEmailConfirm({
            url: dailyConfirmUrl(baseUrl, subscriber.id),
            unsubscribeUrl: unsubscribeUrl(baseUrl, subscriber.id, "daily"),
          }),
          oneClickUrl: oneClickUrl(baseUrl, subscriber.id, "daily"),
        });
      } catch {
        console.error("[email] morning email confirmation failed");
      }
    });
  }
  return { status: "sent", email };
}

const confirmSchema = z.object({ token: z.string() });

/** The signed token is the credential, so this works signed out. Only this POST confirms; opening the link does not. */
export async function confirmDailyEmail(formData: FormData) {
  const parsed = confirmSchema.safeParse(Object.fromEntries(formData));
  const token = parsed.success ? parsed.data.token : "";
  const id = readDailyConfirmToken(token);
  if (!id || !(await confirmDailySubscriber(id))) redirect("/daily-email/confirm");
  redirect(`/daily-email/confirm?done=1&token=${encodeURIComponent(token)}`);
}
