import { createInsertSchema } from "drizzle-orm/zod";
import { z } from "zod";
import {
  FEEDBACK_BODY_MAX,
  FEEDBACK_REASON_KEYS,
  REPLY_EMAIL_MAX,
  reasonsFor,
} from "@/config/feedback";
import { feedback, feedbackPuzzles, puzzleRatings } from "@/db/schema";
import { registry } from "@/puzzles/registry";

const typeKeys = Object.keys(registry) as [string, ...string[]];

export const feedbackSchema = createInsertSchema(feedback, {
  body: () =>
    z
      .string()
      .trim()
      .min(1, "Write a few words first.")
      .max(FEEDBACK_BODY_MAX, `Keep it to ${FEEDBACK_BODY_MAX} characters.`),
})
  .pick({ body: true })
  .extend({
    reason: z.enum(FEEDBACK_REASON_KEYS, "Choose what it is about."),
    replyEmail: z
      .email("Enter a valid email address, or leave it empty.")
      .max(REPLY_EMAIL_MAX, "That address is too long.")
      .optional(),
    puzzleId: createInsertSchema(feedbackPuzzles).shape.puzzleId.optional(),
    type: z.enum(typeKeys).optional(),
  })
  .refine(({ puzzleId, type }) => !(puzzleId && type), {
    path: ["type"],
    error: "Choose one subject.",
  })
  .refine(
    ({ reason, puzzleId }) =>
      reasonsFor(puzzleId ? "puzzle" : "general").some(
        ({ key }) => key === reason,
      ),
    { path: ["reason"], error: "Choose what it is about." },
  );

export type FeedbackInput = z.infer<typeof feedbackSchema>;

/** `liked: null` takes the rating back. */
export const ratingSchema = createInsertSchema(puzzleRatings, {
  liked: (schema) => schema.nullable(),
}).pick({ puzzleId: true, liked: true });
