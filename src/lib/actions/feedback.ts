"use server";

import { createHmac } from "node:crypto";
import * as Sentry from "@sentry/nextjs";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { CONTACT_EMAIL } from "@/config/about";
import { accountLimitKey } from "@/config/account";
import {
  FEEDBACK_LIMIT,
  FEEDBACK_LIMIT_PREFIX,
  URGENT_REASON,
  reasonLabel,
} from "@/config/feedback";
import { env } from "@/env";
import { authBaseURL } from "@/lib/auth";
import { resolveFeedbackReport } from "@/lib/data/admin-feedback";
import { unlessDatabaseDown } from "@/lib/data/database-down";
import {
  getReportedPuzzle,
  insertFeedback,
  savePuzzleRating,
} from "@/lib/data/feedback";
import { takeRateLimit } from "@/lib/data/rate-limit";
import { getCurrentUser, requireAdmin, requireUser } from "@/lib/data/user";
import { emailOrigin } from "@/lib/email/origin";
import { sendEmail } from "@/lib/email/send";
import { feedbackReport } from "@/lib/email/templates/feedback-report";
import { feedbackSchema, ratingSchema } from "@/lib/forms/feedback";

export type FeedbackState = {
  status: "idle" | "sent" | "invalid" | "limited" | "error" | "down";
  errors?: Partial<Record<"reason" | "body" | "replyEmail", string>>;
};

/** An account for a signed-in sender, a keyed hash of the address for anyone else: no address is kept. */
async function limiterKey(userId: string | null) {
  if (userId) return accountLimitKey("feedback", userId);
  const requestHeaders = await headers();
  const client =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown";
  return `${FEEDBACK_LIMIT_PREFIX}ip:${createHmac("sha256", env.BETTER_AUTH_SECRET).update(client).digest("base64url")}`;
}

/** Public: no account is needed. Only the reason, the note and what it is about are read from the form. */
export async function submitFeedback(
  _prev: FeedbackState,
  formData: FormData,
): Promise<FeedbackState> {
  return unlessDatabaseDown(() => storeFeedback(formData), { status: "down" } as const);
}

async function storeFeedback(formData: FormData): Promise<FeedbackState> {
  const user = await getCurrentUser({ disableCookieCache: true });
  const field = (name: string) => formData.get(name) || undefined;
  const parsed = feedbackSchema.safeParse({
    reason: field("reason"),
    body: formData.get("body"),
    replyEmail: user ? undefined : field("replyEmail"),
    puzzleId: field("puzzleId"),
    type: field("type"),
  });
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      status: "invalid",
      errors: {
        reason: fieldErrors.reason?.[0],
        body: fieldErrors.body?.[0],
        replyEmail: fieldErrors.replyEmail?.[0],
      },
    };
  }
  const { puzzleId, reason, body } = parsed.data;
  const puzzle = puzzleId ? await getReportedPuzzle(puzzleId) : undefined;
  if (puzzleId && !puzzle) return { status: "error" };
  if (!(await takeRateLimit(await limiterKey(user?.id ?? null), FEEDBACK_LIMIT))) {
    return { status: "limited" };
  }
  await insertFeedback({ ...parsed.data, userId: user?.id ?? null });
  if (puzzle && reason === URGENT_REASON) {
    const requestHeaders = await headers();
    const origin = emailOrigin(
      authBaseURL ?? requestHeaders.get("origin") ?? "http://localhost:3000",
      env.VERCEL_ENV,
    );
    after(async () => {
      try {
        await sendEmail({
          to: CONTACT_EMAIL,
          ...feedbackReport({
            puzzleTitle: puzzle.title,
            typeName: puzzle.type.name,
            reason: reasonLabel(reason),
            note: body,
            url: `${origin}/admin/feedback`,
          }),
        });
      } catch (error) {
        console.error("[email] puzzle report failed");
        Sentry.captureException(error);
      }
    });
  }
  return { status: "sent" };
}

/** Sets, changes or (with null) takes back the signed-in player's rating of a puzzle they have solved. */
export async function setPuzzleRating(puzzleId: string, liked: boolean | null) {
  await requireUser();
  const parsed = ratingSchema.safeParse({ puzzleId, liked });
  if (!parsed.success) return { ok: false as const, error: "invalid" as const };
  if (!(await savePuzzleRating(parsed.data.puzzleId, parsed.data.liked))) {
    return { ok: false as const, error: "not-solved" as const };
  }
  refresh();
  return { ok: true as const };
}

export async function resolveFeedback(formData: FormData) {
  await requireAdmin();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  await resolveFeedbackReport(id.data);
  refresh();
}
