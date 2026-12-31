"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ACCOUNT_DELETED_PATH,
  accountLimitKey,
  DELETE_LIMIT,
  EMAIL_CHANGE_LIMIT,
} from "@/config/account";
import { OUTAGE_FORM } from "@/config/outage";
import { auth } from "@/lib/auth";
import { findOutage, unlessDatabaseDown } from "@/lib/data/database-down";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { requireUser } from "@/lib/data/user";
import { changeEmailSchema, deleteAccountSchema } from "@/lib/forms/auth";

export type DeleteAccountState = { error?: string };

/** Deletes the signed-in account through Better Auth, which checks the password. The target is always the session's user, never a submitted id. */
export async function deleteAccount(
  _prev: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  return unlessDatabaseDown(() => removeAccount(formData), { error: OUTAGE_FORM });
}

async function removeAccount(formData: FormData): Promise<DeleteAccountState> {
  const { id } = await requireUser();
  const parsed = deleteAccountSchema.safeParse({
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: z.flattenError(parsed.error).fieldErrors.password?.[0] };
  }
  if (!(await takeRateLimit(accountLimitKey("delete", id), DELETE_LIMIT))) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }
  try {
    await auth.api.deleteUser({
      headers: await headers(),
      body: { password: parsed.data.password },
    });
  } catch (error) {
    if (!(error instanceof APIError) || (await findOutage(error))) throw error;
    return { error: "That isn't your password. Nothing has been deleted." };
  }
  redirect(ACCOUNT_DELETED_PATH);
}

export type ChangeEmailState = {
  error?: string;
  sentTo?: string;
  /** What was typed, so the form keeps it when refused for an outage. */
  email?: string;
};

/** Starts Better Auth's change-email flow. The reply is the same whether or not the new address is taken. */
export async function changeEmail(
  _prev: ChangeEmailState,
  formData: FormData,
): Promise<ChangeEmailState> {
  return unlessDatabaseDown(() => startEmailChange(formData), {
    error: OUTAGE_FORM,
    email: String(formData.get("email") ?? ""),
  });
}

async function startEmailChange(formData: FormData): Promise<ChangeEmailState> {
  const { id } = await requireUser();
  const parsed = changeEmailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: z.flattenError(parsed.error).fieldErrors.email?.[0] };
  }
  if (!(await takeRateLimit(accountLimitKey("email", id), EMAIL_CHANGE_LIMIT))) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }
  try {
    await auth.api.changeEmail({
      headers: await headers(),
      body: { newEmail: parsed.data.email, callbackURL: "/settings" },
    });
  } catch (error) {
    if (!(error instanceof APIError) || (await findOutage(error))) throw error;
    return { error: "That address can't be used." };
  }
  return { sentTo: parsed.data.email };
}
