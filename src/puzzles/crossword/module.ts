import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";
import type { PuzzleTypeModule } from "../registry";
import { check, checkCell, revealCell } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  crosswordAttemptCells,
  crosswordAttempts,
  crosswordCells,
  crosswordClueSegments,
  crosswordClues,
  crosswordPuzzles,
} from "./tables";
import { verifyCrossword } from "./verify";

export const crosswordModule = {
  schema,
  meta: { key: "crossword" },
  load,
  loadSolution,
  check,
  checkCell,
  revealCell,
  verify: verifyCrossword,
  async upsertContent(tx, puzzleId, { cells, clues, ...puzzle }) {
    await tx
      .insert(crosswordPuzzles)
      .values({ ...puzzle, puzzleId })
      .onConflictDoUpdate({
        target: crosswordPuzzles.puzzleId,
        set: { style: puzzle.style, rows: puzzle.rows, cols: puzzle.cols },
      });
    await tx
      .insert(crosswordCells)
      .values(cells.map((cell) => ({ ...cell, puzzleId })))
      .onConflictDoUpdate({
        target: [
          crosswordCells.puzzleId,
          crosswordCells.row,
          crosswordCells.col,
        ],
        set: { letter: sql`excluded.letter` },
      });
    const tuple = (...values: (string | number)[]) =>
      sql`(${sql.join(values, sql`, `)})`;
    await tx.delete(crosswordClues).where(
      and(
        eq(crosswordClues.puzzleId, puzzleId),
        sql`(${crosswordClues.direction}::text, ${crosswordClues.row}, ${crosswordClues.col}) not in (${sql.join(
          clues.map(({ direction, row, col }) => tuple(direction, row, col)),
          sql`, `,
        )})`,
      ),
    );
    await tx.delete(crosswordCells).where(
      and(
        eq(crosswordCells.puzzleId, puzzleId),
        sql`(${crosswordCells.row}, ${crosswordCells.col}) not in (${sql.join(
          cells.map(({ row, col }) => tuple(row, col)),
          sql`, `,
        )})`,
      ),
    );
    await tx
      .insert(crosswordClues)
      .values(
        clues.map(({ direction, row, col, clueText }) => ({
          puzzleId,
          direction,
          row,
          col,
          clueText,
        })),
      )
      .onConflictDoUpdate({
        target: [
          crosswordClues.puzzleId,
          crosswordClues.direction,
          crosswordClues.row,
          crosswordClues.col,
        ],
        set: { clueText: sql`excluded.clue_text` },
      });
    await tx
      .delete(crosswordClueSegments)
      .where(eq(crosswordClueSegments.puzzleId, puzzleId));
    await tx.insert(crosswordClueSegments).values(
      clues.flatMap(({ segments, separators, direction, row, col }) =>
        segments.map((length, position) => ({
          puzzleId,
          direction,
          row,
          col,
          position,
          length,
          separator:
            position === segments.length - 1
              ? null
              : (separators?.[position] ?? "word"),
        })),
      ),
    );
  },
  async readContent(database) {
    const [heads, cells, clues, segments] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: crosswordPuzzles.puzzleId,
          style: crosswordPuzzles.style,
          rows: crosswordPuzzles.rows,
          cols: crosswordPuzzles.cols,
        })
        .from(crosswordPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, crosswordPuzzles.puzzleId)),
      database
        .select({
          puzzleId: crosswordCells.puzzleId,
          row: crosswordCells.row,
          col: crosswordCells.col,
          letter: crosswordCells.letter,
        })
        .from(crosswordCells),
      database
        .select({
          puzzleId: crosswordClues.puzzleId,
          direction: crosswordClues.direction,
          row: crosswordClues.row,
          col: crosswordClues.col,
          clueText: crosswordClues.clueText,
        })
        .from(crosswordClues),
      database
        .select({
          puzzleId: crosswordClueSegments.puzzleId,
          direction: crosswordClueSegments.direction,
          row: crosswordClueSegments.row,
          col: crosswordClueSegments.col,
          position: crosswordClueSegments.position,
          length: crosswordClueSegments.length,
          separator: crosswordClueSegments.separator,
        })
        .from(crosswordClueSegments)
        .orderBy(crosswordClueSegments.position),
    ]);
    const cellsOf = groupBy(cells, ({ puzzleId }) => puzzleId);
    const cluesOf = groupBy(clues, ({ puzzleId }) => puzzleId);
    const segmentsOf = groupBy(
      segments,
      ({ puzzleId, direction, row, col }) =>
        `${puzzleId}/${direction}/${row}/${col}`,
    );
    return new Map(
      heads.map(({ slug, puzzleId, style, rows, cols }) => [
        slug,
        {
          style,
          rows,
          cols,
          cells: (cellsOf.get(puzzleId) ?? []).map(({ row, col, letter }) => ({
            row,
            col,
            letter,
          })),
          clues: (cluesOf.get(puzzleId) ?? []).map(
            ({ direction, row, col, clueText }) => {
              const parts =
                segmentsOf.get(`${puzzleId}/${direction}/${row}/${col}`) ?? [];
              return {
                direction,
                row,
                col,
                clueText,
                segments: parts.map(({ length }) => length),
                separators: parts.slice(0, -1).map(
                  ({ separator }) => separator ?? "word",
                ),
              };
            },
          ),
        },
      ]),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    clues: content.clues.map((clue) => ({
      ...clue,
      separators:
        clue.separators ?? clue.segments.slice(1).map(() => "word" as const),
    })),
  }),
  async replaceAttemptState(tx, attemptId, { cells }) {
    await tx
      .delete(crosswordAttempts)
      .where(eq(crosswordAttempts.attemptId, attemptId));
    await tx.insert(crosswordAttempts).values({ attemptId });
    if (!cells.length) return;
    await tx
      .insert(crosswordAttemptCells)
      .values(cells.map((cell) => ({ ...cell, attemptId })));
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(crosswordAttempts)
      .where(eq(crosswordAttempts.attemptId, attemptId));
  },
  attemptRoot: crosswordAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.crosswordAttempts.findFirst({
      where: { attemptId },
      columns: {},
      with: { cells: { columns: { row: true, col: true, letter: true } } },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
