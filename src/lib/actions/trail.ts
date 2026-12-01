"use server";

import { z } from "zod";
import { getCaseClosing } from "@/lib/data/trail";
import { answerSchema, attemptSchema } from "@/puzzles/accusation/schema";

const puzzleIdSchema = z.uuid();

/**
 * The finished trail's closing text for a signed-out player. `state` is the accusation's attempt as the
 * browser kept it; the text comes back only when those choices are the right accusation, and null
 * otherwise, so it needs no session and the answer never ships with the landing.
 */
export async function revealCaseClosing(
  puzzleId: string,
  state: unknown,
): Promise<string | null> {
  const attempt = attemptSchema.safeParse(state);
  if (!puzzleIdSchema.safeParse(puzzleId).success || !attempt.success) {
    return null;
  }
  const answer = answerSchema.safeParse(
    Object.fromEntries(
      attempt.data.choices.map(({ kind, optionId }) => [kind, optionId]),
    ),
  );
  if (!answer.success) return null;
  return getCaseClosing(puzzleId, answer.data);
}
