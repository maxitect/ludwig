import { eq } from "drizzle-orm";
import { db } from "@/db";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";
import type { PuzzleTypeModule } from "../registry";
import * as schema from "./schema";
import { fixtureAttemptRows, fixtureItems, fixturePuzzles } from "./tables";

export const fixtureModule = {
  schema,
  meta: { key: "__fixture" },
  async load(puzzleId) {
    const items = await db
      .select({ position: fixtureItems.position, label: fixtureItems.label })
      .from(fixtureItems)
      .where(eq(fixtureItems.puzzleId, puzzleId));
    return { items };
  },
  async loadSolution(puzzleId) {
    const [row] = await db
      .select({ note: fixturePuzzles.note })
      .from(fixturePuzzles)
      .where(eq(fixturePuzzles.puzzleId, puzzleId));
    return row.note;
  },
  check(_payload, solution, answer) {
    return { correct: answer.label === solution };
  },
  checkCell(_payload, solution, _row, _col, value) {
    return { correct: value === solution };
  },
  revealCell(solution) {
    return solution;
  },
  async upsertContent(tx, puzzleId, content) {
    await tx
      .insert(fixturePuzzles)
      .values({ puzzleId, note: content.note })
      .onConflictDoUpdate({
        target: fixturePuzzles.puzzleId,
        set: { note: content.note },
      });
    await tx
      .delete(fixtureItems)
      .where(eq(fixtureItems.puzzleId, puzzleId));
    await tx
      .insert(fixtureItems)
      .values(content.items.map((item) => ({ ...item, puzzleId })));
  },
  async readContent(database) {
    const [heads, items] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: fixturePuzzles.puzzleId,
          note: fixturePuzzles.note,
        })
        .from(fixturePuzzles)
        .innerJoin(puzzles, eq(puzzles.id, fixturePuzzles.puzzleId)),
      database
        .select({
          puzzleId: fixtureItems.puzzleId,
          position: fixtureItems.position,
          label: fixtureItems.label,
        })
        .from(fixtureItems),
    ]);
    const itemsOf = groupBy(items, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.map(({ slug, puzzleId, note }) => [
        slug,
        {
          note,
          items: (itemsOf.get(puzzleId) ?? []).map(({ position, label }) => ({
            position,
            label,
          })),
        },
      ]),
    );
  },
  async replaceAttemptState(tx, attemptId, state) {
    await tx
      .delete(fixtureAttemptRows)
      .where(eq(fixtureAttemptRows.attemptId, attemptId));
    if (!state.rows.length) return;
    await tx
      .insert(fixtureAttemptRows)
      .values(state.rows.map((row) => ({ ...row, attemptId })));
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(fixtureAttemptRows)
      .where(eq(fixtureAttemptRows.attemptId, attemptId));
  },
  attemptRoot: fixtureAttemptRows,
  async loadAttemptState(attemptId) {
    const rows = await db
      .select({
        position: fixtureAttemptRows.position,
        value: fixtureAttemptRows.value,
      })
      .from(fixtureAttemptRows)
      .where(eq(fixtureAttemptRows.attemptId, attemptId))
      .orderBy(fixtureAttemptRows.position);
    return rows.length ? { rows } : null;
  },
  verify(content) {
    const labels = content.items.map((item) => item.label);
    if (new Set(labels).size !== labels.length) {
      throw new Error("duplicate item label: solution is not unique");
    }
  },
} satisfies PuzzleTypeModule<typeof schema, string>;
