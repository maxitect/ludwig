import { createInsertSchema, createSelectSchema } from "drizzle-orm/zod";
import { z } from "zod";
import { puzzleInsertSchema } from "../../db/schema/core";
import {
  accusationAttemptChoices,
  accusationFacts,
  accusationKindEnum,
  accusationOptions,
  accusationPuzzles,
} from "./tables";

export const KINDS = accusationKindEnum.enumValues;

export const MIN_OPTIONS_PER_KIND = 3;

const puzzleSelect = createSelectSchema(accusationPuzzles).pick({
  brief: true,
});
const puzzleInsert = createInsertSchema(accusationPuzzles, {
  summingUp: (text) => text.min(1).max(2000),
}).pick({ brief: true, summingUp: true });
const summingUpSelect = createSelectSchema(accusationPuzzles).pick({
  summingUp: true,
});
const optionSelect = createSelectSchema(accusationOptions).pick({
  id: true,
  kind: true,
  label: true,
});
const optionInsert = createInsertSchema(accusationOptions).pick({
  label: true,
});
const factSelect = createSelectSchema(accusationFacts).pick({
  position: true,
  sentence: true,
});
const factInsert = createInsertSchema(accusationFacts).pick({
  sentence: true,
});
const choiceSelect = createSelectSchema(accusationAttemptChoices).pick({
  kind: true,
  optionId: true,
});
const sourceInsert = puzzleInsertSchema.pick({ typeKey: true, slug: true });

/** The options of every kind in their authored order. The facts and what they eliminate stay on the server. */
export const payloadSchema = z.object({
  ...puzzleSelect.shape,
  options: z.array(optionSelect),
});

/** One option id per kind. */
export const answerSchema = z.object({
  who: optionSelect.shape.id,
  how: optionSelect.shape.id,
  when: optionSelect.shape.id,
});

export const attemptSchema = z.object({ choices: z.array(choiceSelect) });

/** The facts in order, each with the options it rules out, and the authored summing-up. Read only by `check`. */
export const solutionSchema = z.object({
  ...summingUpSelect.shape,
  facts: z.array(
    z.object({
      ...factSelect.shape,
      eliminatedOptionIds: z.array(optionSelect.shape.id),
    }),
  ),
});

const label = optionInsert.shape.label.min(1).max(80);

/** Content names options by label and facts' sources by `(typeKey, slug)`; `upsertContent` resolves both to ids. */
export const contentSchema = z.object({
  brief: puzzleInsert.shape.brief.min(1).max(280),
  summingUp: puzzleInsert.shape.summingUp.optional(),
  options: z.object({
    who: z.array(label).min(MIN_OPTIONS_PER_KIND),
    how: z.array(label).min(MIN_OPTIONS_PER_KIND),
    when: z.array(label).min(MIN_OPTIONS_PER_KIND),
  }),
  facts: z
    .array(
      z.object({
        ...factInsert.shape,
        source: sourceInsert,
        eliminates: z.array(label).min(1),
      }),
    )
    .min(1),
});

export type Payload = z.infer<typeof payloadSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type Attempt = z.infer<typeof attemptSchema>;
export type Solution = z.infer<typeof solutionSchema>;
export type Content = z.infer<typeof contentSchema>;
export type Kind = (typeof KINDS)[number];
