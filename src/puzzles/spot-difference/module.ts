import { and, eq, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  spotDifferenceAttemptFound,
  spotDifferenceAttempts,
  spotDifferenceDifferences,
  spotDifferencePuzzles,
} from "./tables";
import { verifySpotDifference } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

export const spotDifferenceModule = {
  schema,
  meta: { key: "spot-difference" },
  load,
  loadSolution,
  check,
  verify: verifySpotDifference,
  async upsertContent(tx, puzzleId, { sceneKey, differences }) {
    await tx
      .insert(spotDifferencePuzzles)
      .values({ puzzleId, sceneKey })
      .onConflictDoUpdate({
        target: spotDifferencePuzzles.puzzleId,
        set: { sceneKey },
      });
    await tx.delete(spotDifferenceDifferences).where(
      and(
        eq(spotDifferenceDifferences.puzzleId, puzzleId),
        notInArray(
          spotDifferenceDifferences.differenceIndex,
          differences.map((_, differenceIndex) => differenceIndex),
        ),
      ),
    );
    await tx
      .insert(spotDifferenceDifferences)
      .values(
        differences.map((region, differenceIndex) => ({
          ...region,
          puzzleId,
          differenceIndex,
        })),
      )
      .onConflictDoUpdate({
        target: [
          spotDifferenceDifferences.puzzleId,
          spotDifferenceDifferences.differenceIndex,
        ],
        set: {
          x: sql`excluded.x`,
          y: sql`excluded.y`,
          width: sql`excluded.width`,
          height: sql`excluded.height`,
        },
      });
  },
  async readContent(database) {
    const [heads, differences] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: spotDifferencePuzzles.puzzleId,
          sceneKey: spotDifferencePuzzles.sceneKey,
        })
        .from(spotDifferencePuzzles)
        .innerJoin(puzzles, eq(puzzles.id, spotDifferencePuzzles.puzzleId)),
      database
        .select({
          puzzleId: spotDifferenceDifferences.puzzleId,
          differenceIndex: spotDifferenceDifferences.differenceIndex,
          x: spotDifferenceDifferences.x,
          y: spotDifferenceDifferences.y,
          width: spotDifferenceDifferences.width,
          height: spotDifferenceDifferences.height,
        })
        .from(spotDifferenceDifferences),
    ]);
    const differencesOf = groupBy(differences, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.map(({ slug, puzzleId, sceneKey }) => [
        slug,
        {
          sceneKey,
          differences: (differencesOf.get(puzzleId) ?? []).map(
            ({ differenceIndex, x, y, width, height }) => ({
              differenceIndex,
              x,
              y,
              width,
              height,
            }),
          ),
        },
      ]),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    differences: content.differences.map((region, differenceIndex) => ({
      ...region,
      differenceIndex,
    })),
  }),
  async replaceAttemptState(tx, attemptId, { found }) {
    await tx
      .delete(spotDifferenceAttempts)
      .where(eq(spotDifferenceAttempts.attemptId, attemptId));
    await tx.insert(spotDifferenceAttempts).values({ attemptId });
    if (!found.length) return;
    await tx
      .insert(spotDifferenceAttemptFound)
      .values(found.map((differenceIndex) => ({ attemptId, differenceIndex })));
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(spotDifferenceAttempts)
      .where(eq(spotDifferenceAttempts.attemptId, attemptId));
  },
  attemptRoot: spotDifferenceAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.spotDifferenceAttempts.findFirst({
      where: { attemptId },
      columns: {},
      with: {
        found: {
          columns: { differenceIndex: true },
          orderBy: { differenceIndex: "asc" },
        },
      },
    });
    return attempt
      ? schema.attemptSchema.parse({
          found: attempt.found.map(({ differenceIndex }) => differenceIndex),
        })
      : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
