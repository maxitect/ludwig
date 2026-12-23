import { z } from "zod";
import { MAX_SENT_SAVES } from "@/utils/local-progress";

export const MAX_MERGE_ENTRIES = 200;
const MAX_DURATION_MS = 2 ** 31 - 1;

export const localProgressSchema = z.object({
  typeKey: z.string().min(1).max(64),
  state: z.unknown(),
  startedAt: z.number().int().nonnegative(),
  completedAt: z.number().int().nonnegative().optional(),
  durationMs: z.number().int().nonnegative().max(MAX_DURATION_MS).optional(),
  /** When the account last saved the state this work was carried on from offline. */
  base: z.number().int().nonnegative().optional(),
  /** Saves whose answer never came back, so the account may hold any of them. */
  sent: z.array(z.unknown()).max(MAX_SENT_SAVES).optional(),
});

export const mergeEntrySchema = localProgressSchema.extend({ puzzleId: z.uuid() });

/** What an offline save was carried on from; `base` is null when the account held nothing. */
export const carriedFromSchema = z.object({
  base: localProgressSchema.shape.base.unwrap().nullable(),
  sent: localProgressSchema.shape.sent,
});

export const mergeEntriesSchema = z
  .array(mergeEntrySchema)
  .max(MAX_MERGE_ENTRIES);

export type LocalProgress = z.infer<typeof localProgressSchema>;
export type CarriedFrom = z.infer<typeof carriedFromSchema>;
export type MergeEntry = z.infer<typeof mergeEntrySchema>;
