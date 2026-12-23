import { z } from "zod";
import { londonMidnight } from "@/utils/london-time";

/** The London day the second case file opens. Null until it is set (T318): unpublished, so nothing of it shows. */
export const SECOND_CASE_DATE: string | null = null;

export const secondCaseDateSchema = z.iso.date();

/**
 * The `publishedAt` of every content file of the case. `SECOND_CASE_DATE` in the environment opens it for a test or a
 * review; a malformed value throws.
 */
export function secondCasePublishedAt(source: Record<string, string | undefined> = process.env) {
  const date = source.SECOND_CASE_DATE ? secondCaseDateSchema.parse(source.SECOND_CASE_DATE) : SECOND_CASE_DATE;
  return date === null ? null : londonMidnight(date);
}
