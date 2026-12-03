import { eq } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  sightlinesAttemptMarks,
  sightlinesAttempts,
  sightlinesObservers,
  sightlinesObstacles,
  sightlinesPuzzles,
} from "./tables";
import { verifySightlines } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

export const sightlinesModule = {
  schema,
  meta: { key: "sightlines" },
  load,
  loadSolution,
  check: (payload, solution, answer) => ({
    correct: check(payload, solution, answer).correct,
  }),
  verify: verifySightlines,
  async upsertContent(
    tx,
    puzzleId,
    { grid, brief, targetRow, targetCol, observers },
  ) {
    const rows = grid.length;
    const cols = grid[0].length;
    await tx
      .insert(sightlinesPuzzles)
      .values({ puzzleId, rows, cols, targetRow, targetCol, brief })
      .onConflictDoUpdate({
        target: sightlinesPuzzles.puzzleId,
        set: { rows, cols, targetRow, targetCol, brief },
      });
    await tx
      .delete(sightlinesObstacles)
      .where(eq(sightlinesObstacles.puzzleId, puzzleId));
    const obstacles = grid.flatMap((line, row) =>
      [...line].flatMap((ch, col) =>
        ch === "#" ? [{ puzzleId, row, col }] : [],
      ),
    );
    if (obstacles.length) {
      await tx.insert(sightlinesObstacles).values(obstacles);
    }
    await tx
      .delete(sightlinesObservers)
      .where(eq(sightlinesObservers.puzzleId, puzzleId));
    await tx
      .insert(sightlinesObservers)
      .values(observers.map((observer) => ({ ...observer, puzzleId })));
  },
  async readContent(database) {
    const [heads, obstacles, observers] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: sightlinesPuzzles.puzzleId,
          rows: sightlinesPuzzles.rows,
          cols: sightlinesPuzzles.cols,
          brief: sightlinesPuzzles.brief,
          targetRow: sightlinesPuzzles.targetRow,
          targetCol: sightlinesPuzzles.targetCol,
        })
        .from(sightlinesPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, sightlinesPuzzles.puzzleId)),
      database
        .select({
          puzzleId: sightlinesObstacles.puzzleId,
          row: sightlinesObstacles.row,
          col: sightlinesObstacles.col,
        })
        .from(sightlinesObstacles),
      database
        .select({
          puzzleId: sightlinesObservers.puzzleId,
          row: sightlinesObservers.row,
          col: sightlinesObservers.col,
          facing: sightlinesObservers.facing,
          fovDeg: sightlinesObservers.fovDeg,
          name: sightlinesObservers.name,
        })
        .from(sightlinesObservers),
    ]);
    const obstaclesOf = groupBy(obstacles, ({ puzzleId }) => puzzleId);
    const observersOf = groupBy(observers, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.map(({ slug, puzzleId, rows, cols, ...head }) => {
        const blocked = new Set(
          (obstaclesOf.get(puzzleId) ?? []).map(({ row, col }) => `${row},${col}`),
        );
        return [
          slug,
          {
            ...head,
            grid: Array.from({ length: rows }, (_, row) =>
              Array.from({ length: cols }, (_, col) =>
                blocked.has(`${row},${col}`) ? "#" : ".",
              ).join(""),
            ),
            observers: (observersOf.get(puzzleId) ?? []).map(
              ({ row, col, facing, fovDeg, name }) => ({
                row,
                col,
                facing,
                fovDeg,
                name,
              }),
            ),
          },
        ];
      }),
    );
  },
  async replaceAttemptState(tx, attemptId, { marks }) {
    await tx
      .delete(sightlinesAttempts)
      .where(eq(sightlinesAttempts.attemptId, attemptId));
    await tx.insert(sightlinesAttempts).values({ attemptId });
    if (marks.length) {
      await tx
        .insert(sightlinesAttemptMarks)
        .values(marks.map((mark) => ({ ...mark, attemptId })));
    }
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(sightlinesAttempts)
      .where(eq(sightlinesAttempts.attemptId, attemptId));
  },
  attemptRoot: sightlinesAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.sightlinesAttempts.findFirst({
      where: { attemptId },
      columns: {},
      with: { marks: { columns: { row: true, col: true } } },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
