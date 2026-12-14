import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { FEEDBACK_REASONS } from "@/config/feedback";
import { db } from "@/db";
import {
  feedback,
  feedbackPuzzles,
  feedbackPuzzleTypes,
  feedbackReasons,
  puzzleRatings,
} from "@/db/schema";
import { isPublished } from "@/lib/data/puzzles";
import { requireUser } from "@/lib/data/user";
import type { FeedbackInput } from "@/lib/forms/feedback";

export async function upsertFeedbackReasons(
  client: Pick<typeof db, "insert"> = db,
) {
  await client
    .insert(feedbackReasons)
    .values(
      FEEDBACK_REASONS.map(({ key, subject }, index) => ({
        key,
        subject,
        sort: index + 1,
      })),
    )
    .onConflictDoUpdate({
      target: feedbackReasons.key,
      set: { subject: sql`excluded.subject`, sort: sql`excluded.sort` },
    });
}

/** The published puzzle a report names, or undefined. */
export async function getReportedPuzzle(puzzleId: string) {
  return db.query.puzzles.findFirst({
    where: { id: puzzleId, RAW: isPublished },
    columns: { title: true },
    with: { type: { columns: { name: true } } },
  });
}

/** The row and its link go in one transaction, which is when the deferred constraint triggers judge them. */
export async function insertFeedback({
  userId,
  puzzleId,
  type,
  ...values
}: FeedbackInput & { userId: string | null }) {
  await db.transaction(async (tx) => {
    const [{ id }] = await tx
      .insert(feedback)
      .values({
        ...values,
        userId,
        replyEmail: userId ? null : values.replyEmail,
      })
      .returning({ id: feedback.id });
    if (puzzleId) {
      await tx.insert(feedbackPuzzles).values({ feedbackId: id, puzzleId });
    }
    if (type) {
      await tx.insert(feedbackPuzzleTypes).values({ feedbackId: id, type });
    }
  });
}

/** The player's rating of a puzzle: true liked, false not for them, null none. */
export async function getPuzzleRating(userId: string, puzzleId: string) {
  const row = await db.query.puzzleRatings.findFirst({
    where: { userId, puzzleId },
    columns: { liked: true },
  });
  return row?.liked ?? null;
}

/** Sets or (with null) removes the signed-in player's rating. False when they have not solved the puzzle. */
export async function savePuzzleRating(puzzleId: string, liked: boolean | null) {
  const { id: userId } = await requireUser();
  if (liked === null) {
    await db
      .delete(puzzleRatings)
      .where(
        and(
          eq(puzzleRatings.userId, userId),
          eq(puzzleRatings.puzzleId, puzzleId),
        ),
      );
    return true;
  }
  const solve = await db.query.attempts.findFirst({
    where: { userId, puzzleId, completedAt: { isNotNull: true } },
    columns: { id: true },
  });
  if (!solve) return false;
  await db
    .insert(puzzleRatings)
    .values({ userId, puzzleId, liked })
    .onConflictDoUpdate({
      target: [puzzleRatings.userId, puzzleRatings.puzzleId],
      set: { liked, ratedAt: sql`now()` },
    });
  return true;
}
