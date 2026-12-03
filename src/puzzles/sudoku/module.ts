import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  sudokuAttemptCells,
  sudokuAttemptNotes,
  sudokuAttempts,
  sudokuCageCells,
  sudokuCages,
  sudokuGivens,
  sudokuPuzzles,
  sudokuRegionCells,
  sudokuRegionSets,
  sudokuXvMarks,
  sudokuXvSets,
} from "./tables";
import { verifySudoku } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

export const sudokuModule = {
  schema,
  meta: { key: "sudoku" },
  load,
  loadSolution,
  check,
  verify: verifySudoku,
  async upsertContent(tx, puzzleId, { givens, regions, cages, xv }) {
    await tx.insert(sudokuPuzzles).values({ puzzleId }).onConflictDoNothing();
    await tx.delete(sudokuGivens).where(
      and(
        eq(sudokuGivens.puzzleId, puzzleId),
        givens.length
          ? sql`(${sudokuGivens.row}, ${sudokuGivens.col}) not in (${sql.join(
              givens.map(({ row, col }) => sql`(${row}, ${col})`),
              sql`, `,
            )})`
          : undefined,
      ),
    );
    if (givens.length) {
      await tx
        .insert(sudokuGivens)
        .values(givens.map((given) => ({ ...given, puzzleId })))
        .onConflictDoUpdate({
          target: [sudokuGivens.puzzleId, sudokuGivens.row, sudokuGivens.col],
          set: { digit: sql`excluded.digit` },
        });
    }
    if (regions) {
      await tx
        .insert(sudokuRegionSets)
        .values({ puzzleId, kind: regions.kind })
        .onConflictDoUpdate({
          target: sudokuRegionSets.puzzleId,
          set: { kind: regions.kind },
        });
      await tx
        .insert(sudokuRegionCells)
        .values(regions.cells.map((cell) => ({ ...cell, puzzleId })))
        .onConflictDoUpdate({
          target: [
            sudokuRegionCells.puzzleId,
            sudokuRegionCells.row,
            sudokuRegionCells.col,
          ],
          set: { region: sql`excluded.region` },
        });
    } else {
      await tx
        .delete(sudokuRegionSets)
        .where(eq(sudokuRegionSets.puzzleId, puzzleId));
    }

    await tx.delete(sudokuCages).where(eq(sudokuCages.puzzleId, puzzleId));
    if (cages?.length) {
      await tx
        .insert(sudokuCages)
        .values(cages.map(({ sum }, cage) => ({ puzzleId, cage, sum })));
      await tx.insert(sudokuCageCells).values(
        cages.flatMap(({ cells }, cage) =>
          cells.map((cell) => ({ ...cell, puzzleId, cage })),
        ),
      );
    }

    await tx.delete(sudokuXvSets).where(eq(sudokuXvSets.puzzleId, puzzleId));
    if (xv) {
      await tx.insert(sudokuXvSets).values({ puzzleId });
      if (xv.marks.length) {
        await tx
          .insert(sudokuXvMarks)
          .values(xv.marks.map((mark) => ({ ...mark, puzzleId })));
      }
    }
  },
  async readContent(database) {
    const [heads, givens, regionSets, regionCells, cages, cageCells, xvSets, xvMarks] =
      await Promise.all([
        database
          .select({ slug: puzzles.slug, puzzleId: sudokuPuzzles.puzzleId })
          .from(sudokuPuzzles)
          .innerJoin(puzzles, eq(puzzles.id, sudokuPuzzles.puzzleId)),
        database
          .select({
            puzzleId: sudokuGivens.puzzleId,
            row: sudokuGivens.row,
            col: sudokuGivens.col,
            digit: sudokuGivens.digit,
          })
          .from(sudokuGivens),
        database
          .select({
            puzzleId: sudokuRegionSets.puzzleId,
            kind: sudokuRegionSets.kind,
          })
          .from(sudokuRegionSets),
        database
          .select({
            puzzleId: sudokuRegionCells.puzzleId,
            row: sudokuRegionCells.row,
            col: sudokuRegionCells.col,
            region: sudokuRegionCells.region,
          })
          .from(sudokuRegionCells),
        database
          .select({
            puzzleId: sudokuCages.puzzleId,
            cage: sudokuCages.cage,
            sum: sudokuCages.sum,
          })
          .from(sudokuCages),
        database
          .select({
            puzzleId: sudokuCageCells.puzzleId,
            cage: sudokuCageCells.cage,
            row: sudokuCageCells.row,
            col: sudokuCageCells.col,
          })
          .from(sudokuCageCells),
        database
          .select({ puzzleId: sudokuXvSets.puzzleId })
          .from(sudokuXvSets),
        database
          .select({
            puzzleId: sudokuXvMarks.puzzleId,
            row: sudokuXvMarks.row,
            col: sudokuXvMarks.col,
            direction: sudokuXvMarks.direction,
            mark: sudokuXvMarks.mark,
          })
          .from(sudokuXvMarks),
      ]);
    const givensOf = groupBy(givens, ({ puzzleId }) => puzzleId);
    const kindOf = new Map(regionSets.map(({ puzzleId, kind }) => [puzzleId, kind]));
    const regionCellsOf = groupBy(regionCells, ({ puzzleId }) => puzzleId);
    const cagesOf = groupBy(cages, ({ puzzleId }) => puzzleId);
    const cageCellsOf = groupBy(
      cageCells,
      ({ puzzleId, cage }) => `${puzzleId}/${cage}`,
    );
    const hasXv = new Set(xvSets.map(({ puzzleId }) => puzzleId));
    const marksOf = groupBy(xvMarks, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.map(({ slug, puzzleId }) => {
        const kind = kindOf.get(puzzleId);
        const stored = cagesOf.get(puzzleId);
        return [
          slug,
          {
            givens: (givensOf.get(puzzleId) ?? []).map(({ row, col, digit }) => ({
              row,
              col,
              digit,
            })),
            ...(kind && {
              regions: {
                kind,
                cells: (regionCellsOf.get(puzzleId) ?? []).map(
                  ({ row, col, region }) => ({ row, col, region }),
                ),
              },
            }),
            ...(stored && {
              cages: stored.map(({ cage, sum }) => ({
                cage,
                sum,
                cells: (cageCellsOf.get(`${puzzleId}/${cage}`) ?? []).map(
                  ({ row, col }) => ({ row, col }),
                ),
              })),
            }),
            ...(hasXv.has(puzzleId) && {
              xv: {
                marks: (marksOf.get(puzzleId) ?? []).map(
                  ({ row, col, direction, mark }) => ({
                    row,
                    col,
                    direction,
                    mark,
                  }),
                ),
              },
            }),
          },
        ];
      }),
    );
  },
  canonicalContent: ({ cages, ...content }) =>
    cages?.length
      ? { ...content, cages: cages.map((entry, cage) => ({ ...entry, cage })) }
      : content,
  async replaceAttemptState(tx, attemptId, { cells, notes }) {
    await tx
      .delete(sudokuAttempts)
      .where(eq(sudokuAttempts.attemptId, attemptId));
    await tx.insert(sudokuAttempts).values({ attemptId });
    if (cells.length) {
      await tx
        .insert(sudokuAttemptCells)
        .values(cells.map((cell) => ({ ...cell, attemptId })));
    }
    if (notes.length) {
      await tx
        .insert(sudokuAttemptNotes)
        .values(notes.map((note) => ({ ...note, attemptId })));
    }
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(sudokuAttempts)
      .where(eq(sudokuAttempts.attemptId, attemptId));
  },
  attemptRoot: sudokuAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.sudokuAttempts.findFirst({
      where: { attemptId },
      columns: {},
      with: {
        cells: { columns: { row: true, col: true, digit: true } },
        notes: { columns: { row: true, col: true, digit: true } },
      },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
