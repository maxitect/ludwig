import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  rotaAttemptSwaps,
  rotaAttempts,
  rotaClueMaxSwaps,
  rotaClueNeverInRank,
  rotaClueNotInstigator,
  rotaClueUnpoweredSquare,
  rotaClues,
  rotaPuzzles,
  rotaSolutionSwaps,
  rotaSolutions,
  rotaWorkerSquares,
  rotaWorkers,
} from "./tables";
import { verifyRota } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

const clueElement = schema.contentSchema.shape.clues.element;

export const rotaModule = {
  schema,
  meta: { key: "rota" },
  load,
  loadSolution,
  check,
  verify: verifyRota,
  async upsertContent(
    tx,
    puzzleId,
    { brief, victimName, workers, clues, solution },
  ) {
    await tx
      .insert(rotaPuzzles)
      .values({
        puzzleId,
        brief,
        victimWorkerId: sql`pg_catalog.gen_random_uuid()`,
      })
      .onConflictDoUpdate({ target: rotaPuzzles.puzzleId, set: { brief } });
    await tx
      .insert(rotaWorkers)
      .values(workers.map(({ name }) => ({ name, puzzleId })))
      .onConflictDoNothing();
    const storedWorkers = await tx
      .select({ id: rotaWorkers.id, name: rotaWorkers.name })
      .from(rotaWorkers)
      .where(eq(rotaWorkers.puzzleId, puzzleId));
    const idOf = (name: string) => {
      const worker = storedWorkers.find((row) => row.name === name);
      if (!worker) throw new Error(`Unknown rota worker: ${name}`);
      return worker.id;
    };

    await tx
      .update(rotaPuzzles)
      .set({ victimWorkerId: idOf(victimName) })
      .where(eq(rotaPuzzles.puzzleId, puzzleId));

    await tx
      .delete(rotaWorkerSquares)
      .where(eq(rotaWorkerSquares.puzzleId, puzzleId));
    await tx
      .delete(rotaSolutionSwaps)
      .where(eq(rotaSolutionSwaps.puzzleId, puzzleId));
    await tx.insert(rotaWorkerSquares).values(
      workers.flatMap(({ name, intended, final }) => [
        {
          ...intended,
          phase: "intended" as const,
          puzzleId,
          workerId: idOf(name),
        },
        { ...final, phase: "final" as const, puzzleId, workerId: idOf(name) },
      ]),
    );

    const storedClues = await tx
      .select({
        id: rotaClues.id,
        position: rotaClues.position,
        kind: rotaClues.kind,
      })
      .from(rotaClues)
      .where(eq(rotaClues.puzzleId, puzzleId));
    const staleClueIds = storedClues
      .filter(({ position, kind }) => clues[position]?.kind !== kind)
      .map(({ id }) => id);
    if (staleClueIds.length) {
      await tx.delete(rotaClues).where(inArray(rotaClues.id, staleClueIds));
    }
    const upsertedClues = clues.length
      ? await tx
          .insert(rotaClues)
          .values(
            clues.map(({ kind, displayText, speakerName }, position) => ({
              puzzleId,
              position,
              kind,
              displayText,
              speakerWorkerId: speakerName ? idOf(speakerName) : null,
            })),
          )
          .onConflictDoUpdate({
            target: [rotaClues.puzzleId, rotaClues.position],
            set: {
              displayText: sql`excluded.display_text`,
              speakerWorkerId: sql`excluded.speaker_worker_id`,
            },
          })
          .returning({ id: rotaClues.id, position: rotaClues.position })
      : [];
    const clueIds = upsertedClues.map(({ id }) => id);
    if (clueIds.length) {
      await tx
        .delete(rotaClueUnpoweredSquare)
        .where(inArray(rotaClueUnpoweredSquare.clueId, clueIds));
      await tx
        .delete(rotaClueNeverInRank)
        .where(inArray(rotaClueNeverInRank.clueId, clueIds));
      await tx
        .delete(rotaClueMaxSwaps)
        .where(inArray(rotaClueMaxSwaps.clueId, clueIds));
      await tx
        .delete(rotaClueNotInstigator)
        .where(inArray(rotaClueNotInstigator.clueId, clueIds));
    }
    for (const [position, clue] of clues.entries()) {
      const clueId = upsertedClues.find((row) => row.position === position)?.id;
      if (!clueId) throw new Error(`Rota clue not inserted: ${position}`);
      if (clue.kind === "unpowered_square") {
        await tx
          .insert(rotaClueUnpoweredSquare)
          .values({ clueId, file: clue.file, rank: clue.rank });
      } else if (clue.kind === "never_in_rank") {
        await tx.insert(rotaClueNeverInRank).values({
          clueId,
          workerId: idOf(clue.workerName),
          rank: clue.rank,
        });
      } else if (clue.kind === "not_instigator") {
        await tx
          .insert(rotaClueNotInstigator)
          .values({ clueId, workerId: idOf(clue.workerName) });
      } else if (clue.kind === "max_swaps") {
        await tx
          .insert(rotaClueMaxSwaps)
          .values({ clueId, maxSwaps: clue.maxSwaps });
      }
    }

    const instigatorWorkerId = idOf(solution.instigatorName);
    await tx
      .insert(rotaSolutions)
      .values({ puzzleId, instigatorWorkerId })
      .onConflictDoUpdate({
        target: rotaSolutions.puzzleId,
        set: { instigatorWorkerId },
      });
    await tx.delete(rotaWorkers).where(
      and(
        eq(rotaWorkers.puzzleId, puzzleId),
        notInArray(
          rotaWorkers.name,
          workers.map(({ name }) => name),
        ),
      ),
    );
    await tx.insert(rotaSolutionSwaps).values(
      solution.swaps.map(({ a, b, excuse }, index) => ({
        puzzleId,
        step: index + 1,
        workerAId: idOf(a),
        workerBId: idOf(b),
        excuse,
      })),
    );
  },
  async readContent(database) {
    const [
      heads,
      workers,
      squares,
      clues,
      unpowered,
      neverInRank,
      notInstigator,
      maxSwaps,
      solutions,
      swaps,
    ] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: rotaPuzzles.puzzleId,
          brief: rotaPuzzles.brief,
          victimWorkerId: rotaPuzzles.victimWorkerId,
        })
        .from(rotaPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, rotaPuzzles.puzzleId)),
      database
        .select({
          puzzleId: rotaWorkers.puzzleId,
          id: rotaWorkers.id,
          name: rotaWorkers.name,
        })
        .from(rotaWorkers),
      database
        .select({
          workerId: rotaWorkerSquares.workerId,
          phase: rotaWorkerSquares.phase,
          file: rotaWorkerSquares.file,
          rank: rotaWorkerSquares.rank,
        })
        .from(rotaWorkerSquares),
      database
        .select({
          puzzleId: rotaClues.puzzleId,
          id: rotaClues.id,
          kind: rotaClues.kind,
          displayText: rotaClues.displayText,
          speakerWorkerId: rotaClues.speakerWorkerId,
        })
        .from(rotaClues)
        .orderBy(rotaClues.position),
      database
        .select({
          clueId: rotaClueUnpoweredSquare.clueId,
          file: rotaClueUnpoweredSquare.file,
          rank: rotaClueUnpoweredSquare.rank,
        })
        .from(rotaClueUnpoweredSquare),
      database
        .select({
          clueId: rotaClueNeverInRank.clueId,
          workerId: rotaClueNeverInRank.workerId,
          rank: rotaClueNeverInRank.rank,
        })
        .from(rotaClueNeverInRank),
      database
        .select({
          clueId: rotaClueNotInstigator.clueId,
          workerId: rotaClueNotInstigator.workerId,
        })
        .from(rotaClueNotInstigator),
      database
        .select({
          clueId: rotaClueMaxSwaps.clueId,
          maxSwaps: rotaClueMaxSwaps.maxSwaps,
        })
        .from(rotaClueMaxSwaps),
      database
        .select({
          puzzleId: rotaSolutions.puzzleId,
          instigatorWorkerId: rotaSolutions.instigatorWorkerId,
        })
        .from(rotaSolutions),
      database
        .select({
          puzzleId: rotaSolutionSwaps.puzzleId,
          step: rotaSolutionSwaps.step,
          workerAId: rotaSolutionSwaps.workerAId,
          workerBId: rotaSolutionSwaps.workerBId,
          excuse: rotaSolutionSwaps.excuse,
        })
        .from(rotaSolutionSwaps)
        .orderBy(rotaSolutionSwaps.step),
    ]);
    const nameOf = new Map(workers.map(({ id, name }) => [id, name]));
    const name = (id: string) => nameOf.get(id) ?? "";
    const workersOf = groupBy(workers, ({ puzzleId }) => puzzleId);
    const squaresOf = new Map(
      squares.map(({ workerId, phase, file, rank }) => [
        `${workerId}/${phase}`,
        { file, rank },
      ]),
    );
    const cluesOf = groupBy(clues, ({ puzzleId }) => puzzleId);
    const unpoweredOf = new Map(unpowered.map(({ clueId, ...rest }) => [clueId, rest]));
    const neverOf = new Map(neverInRank.map((row) => [row.clueId, row]));
    const notInstigatorOf = new Map(notInstigator.map((row) => [row.clueId, row]));
    const maxSwapsOf = new Map(maxSwaps.map((row) => [row.clueId, row]));
    const solutionOf = new Map(solutions.map((row) => [row.puzzleId, row]));
    const swapsOf = groupBy(swaps, ({ puzzleId }) => puzzleId);
    const clueParams = (kind: string, id: string) => {
      switch (kind) {
        case "unpowered_square":
          return unpoweredOf.get(id);
        case "never_in_rank": {
          const row = neverOf.get(id);
          return row && { workerName: name(row.workerId), rank: row.rank };
        }
        case "not_instigator": {
          const row = notInstigatorOf.get(id);
          return row && { workerName: name(row.workerId) };
        }
        case "max_swaps":
          return maxSwapsOf.get(id);
        default:
          return {};
      }
    };
    return new Map(
      heads.flatMap(({ slug, puzzleId, brief, victimWorkerId }) => {
        const solution = solutionOf.get(puzzleId);
        if (!solution) return [];
        return [
          [
            slug,
            {
              brief,
              victimName: name(victimWorkerId),
              workers: (workersOf.get(puzzleId) ?? []).flatMap(({ id, name }) => {
                const intended = squaresOf.get(`${id}/intended`);
                const final = squaresOf.get(`${id}/final`);
                return intended && final ? [{ name, intended, final }] : [];
              }),
              clues: (cluesOf.get(puzzleId) ?? []).map(
                ({ id, kind, displayText, speakerWorkerId }, position) => ({
                  ...clueElement.parse({
                    kind,
                    displayText,
                    ...(speakerWorkerId && { speakerName: name(speakerWorkerId) }),
                    ...clueParams(kind, id),
                  }),
                  position,
                }),
              ),
              solution: {
                instigatorName: name(solution.instigatorWorkerId),
                swaps: (swapsOf.get(puzzleId) ?? []).map(
                  ({ step, workerAId, workerBId, excuse }) => ({
                    step,
                    a: name(workerAId),
                    b: name(workerBId),
                    excuse,
                  }),
                ),
              },
            },
          ] as const,
        ];
      }),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    clues: content.clues.map((clue, position) => ({ ...clue, position })),
    solution: {
      ...content.solution,
      swaps: content.solution.swaps.map((swap, index) => ({
        ...swap,
        step: index + 1,
      })),
    },
  }),
  async replaceAttemptState(tx, attemptId, { swaps, instigatorWorkerId }) {
    await tx.delete(rotaAttempts).where(eq(rotaAttempts.attemptId, attemptId));
    await tx.insert(rotaAttempts).values({ attemptId, instigatorWorkerId });
    if (!swaps.length) return;
    await tx
      .insert(rotaAttemptSwaps)
      .values(
        swaps.map((swap, index) => ({ ...swap, attemptId, step: index + 1 })),
      );
  },
  async clearAttemptState(attemptId) {
    await db.delete(rotaAttempts).where(eq(rotaAttempts.attemptId, attemptId));
  },
  attemptRoot: rotaAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.rotaAttempts.findFirst({
      where: { attemptId },
      columns: { instigatorWorkerId: true },
      with: {
        swaps: {
          columns: { workerAId: true, workerBId: true },
          orderBy: { step: "asc" },
        },
      },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
