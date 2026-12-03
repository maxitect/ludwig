import { and, eq, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  gearAttemptSwaps,
  gearAttempts,
  gearMeshes,
  gearPuzzleGears,
  gearPuzzles,
  gearSolutionSwaps,
  gearSolutions,
} from "./tables";
import { verifyContent } from "./verify-stored";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

const ordered = (a: string, b: string) =>
  a < b ? { gearAId: a, gearBId: b } : { gearAId: b, gearBId: a };

/** A mesh or swap is stored with its gears in id order, so labels compare as an unordered pair. */
const labelPair = (a: string, b: string) =>
  a < b ? { a, b } : { a: b, b: a };

export const gearsModule = {
  schema,
  meta: { key: "gears" },
  verify: verifyContent,
  load,
  loadSolution,
  check,
  async upsertContent(tx, puzzleId, { gears, meshes, solution, ...puzzle }) {
    const columns = {
      slotCount: puzzle.slotCount,
      mIn: puzzle.mIn,
      mOut: puzzle.mOut,
      maxAdjustments: puzzle.maxAdjustments,
      occlusion: puzzle.occlusion,
      generatorSeed: puzzle.generatorSeed ?? null,
    };
    await tx
      .insert(gearPuzzles)
      .values({ ...columns, puzzleId })
      .onConflictDoUpdate({ target: gearPuzzles.puzzleId, set: columns });

    const driver = gears.find((gear) => gear.isDriver);
    await tx
      .update(gearPuzzleGears)
      .set({ isDriver: false })
      .where(
        and(
          eq(gearPuzzleGears.puzzleId, puzzleId),
          eq(gearPuzzleGears.isDriver, true),
          driver ? sql`${gearPuzzleGears.label} <> ${driver.label}` : undefined,
        ),
      );
    const upserted = await tx
      .insert(gearPuzzleGears)
      .values(gears.map((gear) => ({ ...gear, puzzleId })))
      .onConflictDoUpdate({
        target: [gearPuzzleGears.puzzleId, gearPuzzleGears.label],
        set: {
          teeth: sql`excluded.teeth`,
          startSlot: sql`excluded.start_slot`,
          initialOffset: sql`excluded.initial_offset`,
          halfWidthDeg: sql`excluded.half_width_deg`,
          isDriver: sql`excluded.is_driver`,
        },
      })
      .returning({ id: gearPuzzleGears.id, label: gearPuzzleGears.label });
    const idOf = (label: string) => {
      const gear = upserted.find((row) => row.label === label);
      if (!gear) throw new Error(`Unknown gear label: ${label}`);
      return gear.id;
    };
    const solutionColumns = {
      crank: solution.crank,
      convergence: solution.convergence,
      killerGearId: idOf(solution.killerLabel),
    };
    await tx
      .insert(gearSolutions)
      .values({ ...solutionColumns, puzzleId })
      .onConflictDoUpdate({
        target: gearSolutions.puzzleId,
        set: solutionColumns,
      });
    await tx.delete(gearMeshes).where(eq(gearMeshes.puzzleId, puzzleId));
    await tx
      .delete(gearSolutionSwaps)
      .where(eq(gearSolutionSwaps.puzzleId, puzzleId));
    await tx.delete(gearPuzzleGears).where(
      and(
        eq(gearPuzzleGears.puzzleId, puzzleId),
        notInArray(
          gearPuzzleGears.label,
          gears.map((gear) => gear.label),
        ),
      ),
    );
    await tx.insert(gearMeshes).values(
      meshes.map(({ a, b }) => ({
        ...ordered(idOf(a), idOf(b)),
        puzzleId,
      })),
    );
    if (!solution.swaps.length) return;
    await tx.insert(gearSolutionSwaps).values(
      solution.swaps.map(({ a, b }) => ({
        ...ordered(idOf(a), idOf(b)),
        puzzleId,
      })),
    );
  },
  async readContent(database) {
    const [heads, gears, meshes, solutions, swaps] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: gearPuzzles.puzzleId,
          slotCount: gearPuzzles.slotCount,
          mIn: gearPuzzles.mIn,
          mOut: gearPuzzles.mOut,
          maxAdjustments: gearPuzzles.maxAdjustments,
          occlusion: gearPuzzles.occlusion,
          generatorSeed: gearPuzzles.generatorSeed,
        })
        .from(gearPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, gearPuzzles.puzzleId)),
      database
        .select({
          puzzleId: gearPuzzleGears.puzzleId,
          id: gearPuzzleGears.id,
          label: gearPuzzleGears.label,
          teeth: gearPuzzleGears.teeth,
          startSlot: gearPuzzleGears.startSlot,
          initialOffset: gearPuzzleGears.initialOffset,
          halfWidthDeg: gearPuzzleGears.halfWidthDeg,
          isDriver: gearPuzzleGears.isDriver,
        })
        .from(gearPuzzleGears),
      database
        .select({
          puzzleId: gearMeshes.puzzleId,
          a: gearMeshes.gearAId,
          b: gearMeshes.gearBId,
        })
        .from(gearMeshes),
      database
        .select({
          puzzleId: gearSolutions.puzzleId,
          crank: gearSolutions.crank,
          convergence: gearSolutions.convergence,
          killerGearId: gearSolutions.killerGearId,
        })
        .from(gearSolutions),
      database
        .select({
          puzzleId: gearSolutionSwaps.puzzleId,
          a: gearSolutionSwaps.gearAId,
          b: gearSolutionSwaps.gearBId,
        })
        .from(gearSolutionSwaps),
    ]);
    const gearsOf = groupBy(gears, ({ puzzleId }) => puzzleId);
    const meshesOf = groupBy(meshes, ({ puzzleId }) => puzzleId);
    const solutionOf = new Map(solutions.map((row) => [row.puzzleId, row]));
    const swapsOf = groupBy(swaps, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.flatMap(({ slug, puzzleId, ...head }) => {
        const puzzleGears = gearsOf.get(puzzleId) ?? [];
        const labelOf = new Map(puzzleGears.map(({ id, label }) => [id, label]));
        const pair = ({ a, b }: { a: string; b: string }) =>
          labelPair(labelOf.get(a) ?? "", labelOf.get(b) ?? "");
        const solution = solutionOf.get(puzzleId);
        if (!solution) return [];
        return [
          [
            slug,
            {
              ...head,
              gears: puzzleGears.map(
                ({ label, teeth, startSlot, initialOffset, halfWidthDeg, isDriver }) => ({
                  label,
                  teeth,
                  startSlot,
                  initialOffset,
                  halfWidthDeg,
                  isDriver,
                }),
              ),
              meshes: (meshesOf.get(puzzleId) ?? []).map(pair),
              solution: {
                crank: solution.crank,
                convergence: solution.convergence,
                killerLabel: labelOf.get(solution.killerGearId) ?? "",
                swaps: (swapsOf.get(puzzleId) ?? []).map(pair),
              },
            },
          ] as const,
        ];
      }),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    generatorSeed: content.generatorSeed ?? null,
    meshes: content.meshes.map(({ a, b }) => labelPair(a, b)),
    solution: {
      ...content.solution,
      swaps: content.solution.swaps.map(({ a, b }) => labelPair(a, b)),
    },
  }),
  async replaceAttemptState(tx, attemptId, { swaps, ...state }) {
    await tx.delete(gearAttempts).where(eq(gearAttempts.attemptId, attemptId));
    await tx.insert(gearAttempts).values({ ...state, attemptId });
    if (!swaps.length) return;
    await tx.insert(gearAttemptSwaps).values(
      swaps.map(({ gearAId, gearBId }) => ({
        ...ordered(gearAId, gearBId),
        attemptId,
      })),
    );
  },
  async clearAttemptState(attemptId) {
    await db.delete(gearAttempts).where(eq(gearAttempts.attemptId, attemptId));
  },
  attemptRoot: gearAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.gearAttempts.findFirst({
      where: { attemptId },
      columns: { crank: true, convergence: true, accusedGearId: true },
      with: { swaps: { columns: { gearAId: true, gearBId: true } } },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
