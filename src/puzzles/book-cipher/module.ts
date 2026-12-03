import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  bookCipherAttempts,
  bookCipherPuzzles,
  bookCipherRefs,
  bookTexts,
} from "./tables";
import { verifyBookCipher } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

export const bookCipherModule = {
  schema,
  meta: { key: "book-cipher" },
  load,
  loadSolution,
  check,
  verify: verifyBookCipher,
  async upsertContent(tx, puzzleId, { textSlug, refs }) {
    const [text] = await tx
      .select({ id: bookTexts.id })
      .from(bookTexts)
      .where(eq(bookTexts.slug, textSlug));
    if (!text) throw new Error(`Book text not found: ${textSlug}`);

    await tx
      .delete(bookCipherRefs)
      .where(
        and(
          eq(bookCipherRefs.puzzleId, puzzleId),
          ne(bookCipherRefs.textId, text.id),
        ),
      );
    await tx
      .insert(bookCipherPuzzles)
      .values({ puzzleId, textId: text.id })
      .onConflictDoUpdate({
        target: bookCipherPuzzles.puzzleId,
        set: { textId: sql`excluded.text_id` },
      });
    await tx
      .delete(bookCipherRefs)
      .where(
        and(
          eq(bookCipherRefs.puzzleId, puzzleId),
          sql`${bookCipherRefs.position} >= ${refs.length}`,
        ),
      );
    await tx
      .insert(bookCipherRefs)
      .values(refs.map((ref, position) => ({ ...ref, puzzleId, position })))
      .onConflictDoUpdate({
        target: [bookCipherRefs.puzzleId, bookCipherRefs.position],
        set: {
          page: sql`excluded.page`,
          line: sql`excluded.line`,
          wordIndex: sql`excluded.word_index`,
        },
      });
  },
  async readContent(database) {
    const [heads, refs] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: bookCipherPuzzles.puzzleId,
          textSlug: bookTexts.slug,
        })
        .from(bookCipherPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, bookCipherPuzzles.puzzleId))
        .innerJoin(bookTexts, eq(bookTexts.id, bookCipherPuzzles.textId)),
      database
        .select({
          puzzleId: bookCipherRefs.puzzleId,
          position: bookCipherRefs.position,
          page: bookCipherRefs.page,
          line: bookCipherRefs.line,
          wordIndex: bookCipherRefs.wordIndex,
        })
        .from(bookCipherRefs),
    ]);
    const refsOf = groupBy(refs, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.map(({ slug, puzzleId, textSlug }) => [
        slug,
        {
          textSlug,
          refs: (refsOf.get(puzzleId) ?? []).map(
            ({ position, page, line, wordIndex }) => ({
              position,
              page,
              line,
              wordIndex,
            }),
          ),
        },
      ]),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    refs: content.refs.map((ref, position) => ({ ...ref, position })),
  }),
  async replaceAttemptState(tx, attemptId, { answer }) {
    await tx
      .delete(bookCipherAttempts)
      .where(eq(bookCipherAttempts.attemptId, attemptId));
    await tx.insert(bookCipherAttempts).values({ attemptId, answer });
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(bookCipherAttempts)
      .where(eq(bookCipherAttempts.attemptId, attemptId));
  },
  attemptRoot: bookCipherAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.bookCipherAttempts.findFirst({
      where: { attemptId },
      columns: { answer: true },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
