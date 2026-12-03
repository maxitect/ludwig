import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  norinoriAttemptMarks,
  norinoriAttempts,
  norinoriPuzzles,
  norinoriRegionCells,
} from "./tables";
import { regionCells, verifyNorinori } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

export const norinoriModule = {
  schema,
  meta: { key: "norinori" },
  load,
  loadSolution,
  check,
  verify: verifyNorinori,
  async upsertContent(tx, puzzleId, content) {
    const { rows, cols } = content;
    await tx
      .insert(norinoriPuzzles)
      .values({ puzzleId, rows, cols })
      .onConflictDoUpdate({
        target: norinoriPuzzles.puzzleId,
        set: { rows, cols },
      });
    const cells = regionCells(content);
    await tx.delete(norinoriRegionCells).where(
      and(
        eq(norinoriRegionCells.puzzleId, puzzleId),
        sql`(${norinoriRegionCells.row}, ${norinoriRegionCells.col}) not in (${sql.join(
          cells.map(({ row, col }) => sql`(${row}, ${col})`),
          sql`, `,
        )})`,
      ),
    );
    await tx
      .insert(norinoriRegionCells)
      .values(cells.map((cell) => ({ ...cell, puzzleId })))
      .onConflictDoUpdate({
        target: [
          norinoriRegionCells.puzzleId,
          norinoriRegionCells.row,
          norinoriRegionCells.col,
        ],
        set: { region: sql`excluded.region` },
      });
  },
  async readContent(database) {
    const [heads, cells] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: norinoriPuzzles.puzzleId,
          rows: norinoriPuzzles.rows,
          cols: norinoriPuzzles.cols,
        })
        .from(norinoriPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, norinoriPuzzles.puzzleId)),
      database
        .select({
          puzzleId: norinoriRegionCells.puzzleId,
          row: norinoriRegionCells.row,
          col: norinoriRegionCells.col,
          region: norinoriRegionCells.region,
        })
        .from(norinoriRegionCells),
    ]);
    const cellsOf = groupBy(cells, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.map(({ slug, puzzleId, ...head }) => {
        const regions = new Map(
          (cellsOf.get(puzzleId) ?? []).map(({ row, col, region }) => [
            `${row},${col}`,
            region,
          ]),
        );
        return [
          slug,
          {
            ...head,
            grid: Array.from({ length: head.rows }, (_, row) =>
              Array.from({ length: head.cols }, (_, col) =>
                (regions.get(`${row},${col}`) ?? 0).toString(36),
              ).join(""),
            ),
          },
        ];
      }),
    );
  },
  async replaceAttemptState(tx, attemptId, { marks }) {
    await tx
      .delete(norinoriAttempts)
      .where(eq(norinoriAttempts.attemptId, attemptId));
    await tx.insert(norinoriAttempts).values({ attemptId });
    if (marks.length) {
      await tx
        .insert(norinoriAttemptMarks)
        .values(marks.map((mark) => ({ ...mark, attemptId })));
    }
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(norinoriAttempts)
      .where(eq(norinoriAttempts.attemptId, attemptId));
  },
  attemptRoot: norinoriAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.norinoriAttempts.findFirst({
      where: { attemptId },
      columns: {},
      with: { marks: { columns: { row: true, col: true, mark: true } } },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
