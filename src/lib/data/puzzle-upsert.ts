import "server-only";
import { and, eq, isNull, ne, or, sql } from "drizzle-orm";
import { DatabaseError } from "pg";
import { z } from "zod";
import type { db as appDb } from "@/db";
import { dailyPuzzles, puzzleInsertSchema, puzzles, volumes } from "@/db/schema/core";
import { hiddenPuzzleInsertSchema, hiddenPuzzles } from "@/db/schema/desk";
import type { PuzzleRegistry, Tx } from "@/puzzles/registry";
import { londonMidnight } from "@/utils/london-time";

type Db = typeof appDb;

export const contentMetaSchema = puzzleInsertSchema
  .pick({
    slug: true,
    title: true,
    difficulty: true,
    sourceNote: true,
    publishedAt: true,
    volumePosition: true,
  })
  .extend({
    volume: z.string().optional(),
    daily: z.iso.date().optional(),
    /** Published but never listed: tucked in a `place` on the Desk, or one of a case file's puzzles. */
    hidden: hiddenPuzzleInsertSchema
      .pick({ place: true, caseSlug: true, casePosition: true })
      .optional(),
  });

type ContentMeta = z.infer<typeof contentMetaSchema>;

/**
 * Writes one puzzle (supertype, subtype and children) in a single transaction, updating an
 * existing `(type_key, slug)` in place so content row ids stay stable and attempt data is never
 * touched. A content change that removes a row attempt data references fails the whole puzzle.
 * A puzzle holding the wanted volume position is moved to its negative until its own file is
 * seeded, so two puzzles can swap places across separate transactions.
 * A `daily` date publishes the puzzle at London midnight of that date and keeps its authored
 * `daily_puzzles` row (null generator version) in step; a file without one drops that row.
 * Inside a transaction it runs as a savepoint.
 */
export async function upsertPuzzle(
  db: Db | Tx,
  registry: PuzzleRegistry,
  {
    typeKey,
    meta: { volume, daily, hidden, ...columns },
    content,
  }: { typeKey: string; meta: ContentMeta; content: unknown },
) {
  try {
    return await writePuzzle(db, registry, typeKey, volume, daily, hidden, columns, content);
  } catch (error) {
    const cause = error instanceof Error && error.cause ? error.cause : error;
    if (isAttemptReferenceViolation(cause)) {
      throw new Error(
        `${typeKey}/${columns.slug}: content change removes a row that attempt data references (${cause.constraint}); restore it or delete the affected attempts deliberately`,
      );
    }
    throw error;
  }
}

function isAttemptReferenceViolation(error: unknown): error is DatabaseError {
  return (
    error instanceof DatabaseError &&
    error.code === "23503" &&
    error.message.startsWith("update or delete on table") &&
    (error.table ?? "").includes("attempt")
  );
}

async function writePuzzle(
  db: Db | Tx,
  registry: PuzzleRegistry,
  typeKey: string,
  volume: ContentMeta["volume"],
  daily: ContentMeta["daily"],
  hidden: ContentMeta["hidden"],
  columns: Omit<ContentMeta, "volume" | "daily" | "hidden">,
  content: unknown,
) {
  return db.transaction(async (tx) => {
    const volumeId = volume
      ? (
          await tx
            .select({ id: volumes.id })
            .from(volumes)
            .where(eq(volumes.slug, volume))
        )[0]?.id
      : null;
    if (volume && !volumeId) throw new Error(`unknown volume "${volume}"`);

    const values = {
      ...columns,
      volumePosition: volumeId ? (columns.volumePosition ?? null) : null,
      sourceNote: columns.sourceNote ?? null,
      publishedAt: daily ? londonMidnight(daily) : (columns.publishedAt ?? null),
      volumeId,
    };
    if (values.volumeId && values.volumePosition !== null) {
      await tx
        .update(puzzles)
        .set({ volumePosition: sql`-${puzzles.volumePosition}` })
        .where(
          and(
            eq(puzzles.volumeId, values.volumeId),
            eq(puzzles.volumePosition, values.volumePosition),
            or(ne(puzzles.typeKey, typeKey), ne(puzzles.slug, columns.slug)),
          ),
        );
    }
    const [existing] = await tx
      .select({ id: puzzles.id })
      .from(puzzles)
      .where(and(eq(puzzles.typeKey, typeKey), eq(puzzles.slug, columns.slug)));

    let puzzleId: string;
    if (existing) {
      puzzleId = existing.id;
      await tx.update(puzzles).set(values).where(eq(puzzles.id, puzzleId));
    } else {
      [{ id: puzzleId }] = await tx
        .insert(puzzles)
        .values({ ...values, typeKey })
        .returning({ id: puzzles.id });
    }

    if (daily) {
      await tx
        .insert(dailyPuzzles)
        .values({ typeKey, date: daily, puzzleId })
        .onConflictDoUpdate({
          target: dailyPuzzles.puzzleId,
          set: { date: daily },
        });
    } else if (existing) {
      await tx
        .delete(dailyPuzzles)
        .where(
          and(
            eq(dailyPuzzles.puzzleId, puzzleId),
            isNull(dailyPuzzles.generatorVersion),
          ),
        );
    }

    if (hidden) {
      const location = {
        place: hidden.place ?? null,
        caseSlug: hidden.caseSlug ?? null,
        casePosition: hidden.casePosition ?? null,
      };
      await tx
        .insert(hiddenPuzzles)
        .values({ puzzleId, ...location })
        .onConflictDoUpdate({ target: hiddenPuzzles.puzzleId, set: location });
    } else if (existing) {
      await tx.delete(hiddenPuzzles).where(eq(hiddenPuzzles.puzzleId, puzzleId));
    }

    await registry[typeKey].upsertContent(tx, puzzleId, content);
    return { id: puzzleId, inserted: !existing };
  });
}
