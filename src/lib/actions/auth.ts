"use server";

import { APIError } from "better-auth/api";
import { parseSetCookieHeader, toCookieOptions } from "better-auth/cookies";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { OUTAGE_FORM } from "@/config/outage";
import { auth, authBaseURL } from "@/lib/auth";
import { chooseDigestAtSignUp, stopDailyEmail } from "@/lib/data/daily-subscribers";
import { findOutage, probeDatabase, unlessDatabaseDown } from "@/lib/data/database-down";
import { readDailyConfirmToken } from "@/lib/email/daily-confirm";
import { recordSignUp } from "@/lib/sign-up-events";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpFormSchema,
} from "@/lib/forms/auth";
import { safeRedirectPath } from "@/utils/safe-redirect-path";

export type AuthFormState = {
  fieldErrors: Partial<
    Record<"name" | "email" | "password" | "confirmPassword", string[]>
  >;
  formError?: string;
  sentTo?: string;
  values: { name?: string; email?: string; notifyDigest?: boolean };
};

function echoValues(formData: FormData): AuthFormState["values"] {
  return {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    notifyDigest: formData.has("notifyDigest"),
  };
}

/** The form's answer when the database is down: the message, with what was typed. */
const down = (formData: FormData): AuthFormState => ({
  fieldErrors: {},
  formError: OUTAGE_FORM,
  values: echoValues(formData),
});

/** Better Auth answers a failed query with a bare 500, which must not read as a wrong password. */
async function throwIfDown(response: Response) {
  if (response.status < 500) return;
  const outage = await probeDatabase();
  if (outage) throw outage;
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return unlessDatabaseDown(() => register(formData), down(formData));
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return unlessDatabaseDown(() => logIn(formData), down(formData));
}

export async function resendVerification(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return unlessDatabaseDown(() => resend(formData), down(formData));
}

export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return unlessDatabaseDown(() => sendReset(formData), down(formData));
}

export async function resetPassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return unlessDatabaseDown(() => setPassword(formData), down(formData));
}

async function register(formData: FormData): Promise<AuthFormState> {
  const parsed = signUpFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: echoValues(formData),
    };
  }

  const { notifyDigest, ...account } = parsed.data;
  let created;
  try {
    created = await auth.api.signUpEmail({
      body: {
        ...account,
        callbackURL: verifiedCallback(formData.get("next")),
      },
    });
  } catch (error) {
    if (!(error instanceof APIError) || (await findOutage(error))) throw error;
    return {
      fieldErrors: {},
      formError: "Sign-up failed. Please try again.",
      values: echoValues(formData),
    };
  }
  if (notifyDigest) await chooseDigestAtSignUp(created.user.id);
  else await declineDailyEmail(formData.get("token"), account.email);
  await recordSignUp(formData, notifyDigest);
  // Only e2e accounts outside production are created verified (databaseHooks in lib/auth.ts)
  if (created.user.emailVerified) {
    await auth.api.signInEmail({
      body: { email: account.email, password: account.password },
    });
    redirect(safeRedirectPath(formData.get("next")));
  }
  return { fieldErrors: {}, values: {}, sentTo: account.email };
}

/** A morning email's reader who empties the box means it, or verifying would carry their earlier choice over. */
async function declineDailyEmail(token: FormDataEntryValue | null, email: string) {
  const id = typeof token === "string" ? readDailyConfirmToken(token) : null;
  if (id) await stopDailyEmail(id, email.toLowerCase());
}

function verifiedCallback(next: FormDataEntryValue | null) {
  return `/verified?next=${encodeURIComponent(safeRedirectPath(next))}`;
}

/** Posts through auth.handler, not auth.api, so the rate limit applies. */
async function postToAuth(path: string, body: object) {
  const requestHeaders = new Headers(await headers());
  requestHeaders.set("content-type", "application/json");
  requestHeaders.delete("content-length");
  return auth.handler(
    new Request(`${authBaseURL}/api/auth/${path}`, {
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify(body),
    }),
  );
}

function tooManyRequests(response: Response, what: string) {
  const minutes = Math.ceil(
    Number(response.headers.get("x-retry-after") ?? 0) / 60,
  );
  return `Too many ${what}. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

async function logIn(formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: echoValues(formData),
    };
  }

  // nextCookies skips handler calls, so the session cookie is copied over below
  const response = await postToAuth("sign-in/email", {
    ...parsed.data,
    callbackURL: verifiedCallback(formData.get("next")),
  });
  await throwIfDown(response);

  if (!response.ok) {
    return {
      fieldErrors: {},
      formError:
        response.status === 429
          ? tooManyRequests(response, "sign-in attempts")
          : response.status === 403
            ? "Verify your email first. We've sent you a new link."
            : "Invalid email or password.",
      values: echoValues(formData),
    };
  }
  const cookieJar = await cookies();
  parseSetCookieHeader(response.headers.get("set-cookie") ?? "").forEach(
    (cookie, name) => cookieJar.set(name, cookie.value, toCookieOptions(cookie)),
  );
  redirect(safeRedirectPath(formData.get("next")));
}

async function resend(formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: echoValues(formData),
    };
  }
  const response = await postToAuth("send-verification-email", {
    email: parsed.data.email,
    callbackURL: verifiedCallback(formData.get("next")),
  });
  await throwIfDown(response);
  if (response.status === 429) {
    return {
      fieldErrors: {},
      formError: tooManyRequests(response, "requests"),
      values: echoValues(formData),
    };
  }
  return { fieldErrors: {}, values: {}, sentTo: parsed.data.email };
}

async function sendReset(formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: echoValues(formData),
    };
  }
  const response = await postToAuth("request-password-reset", {
    email: parsed.data.email,
    redirectTo: "/reset-password",
  });
  await throwIfDown(response);
  if (response.status === 429) {
    return {
      fieldErrors: {},
      formError: tooManyRequests(response, "requests"),
      values: echoValues(formData),
    };
  }
  if (!response.ok) console.error("request-password-reset", response.status);
  return { fieldErrors: {}, values: {}, sentTo: parsed.data.email };
}

async function setPassword(formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: {},
    };
  }
  try {
    await auth.api.resetPassword({
      body: { newPassword: parsed.data.password, token: parsed.data.token },
    });
  } catch (error) {
    if (!(error instanceof APIError) || (await findOutage(error))) throw error;
    redirect("/reset-password?error=INVALID_TOKEN");
  }
  redirect("/sign-in?reset=1");
}
