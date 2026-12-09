import { and, eq, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  sceneDifferenceAttemptFound,
  sceneDifferenceAttempts,
  sceneDifferenceDifferences,
  sceneDifferencePuzzles,
} from "./tables";
import { verifySceneDifference } from "./verify";

const columnsOf = ({ region: { min, max }, note }: schema.Content["differences"][number]) => ({
  minX: min.x,
  minY: min.y,
  minZ: min.z,
  maxX: max.x,
  maxY: max.y,
  maxZ: max.z,
  note,
});

export const sceneDifferenceModule = {
  schema,
  meta: { key: "scene-difference" },
  load,
  loadSolution,
  check,
  verify: (content) => verifySceneDifference(content),
  async upsertContent(tx, puzzleId, { sceneKey, differences }) {
    await tx
      .insert(sceneDifferencePuzzles)
      .values({ puzzleId, sceneKey })
      .onConflictDoUpdate({
        target: sceneDifferencePuzzles.puzzleId,
        set: { sceneKey },
      });
    await tx.delete(sceneDifferenceDifferences).where(
      and(
        eq(sceneDifferenceDifferences.puzzleId, puzzleId),
        notInArray(
          sceneDifferenceDifferences.differenceIndex,
          differences.map((_, differenceIndex) => differenceIndex),
        ),
      ),
    );
    await tx
      .insert(sceneDifferenceDifferences)
      .values(
        differences.map((difference, differenceIndex) => ({
          ...columnsOf(difference),
          puzzleId,
          differenceIndex,
        })),
      )
      .onConflictDoUpdate({
        target: [
          sceneDifferenceDifferences.puzzleId,
          sceneDifferenceDifferences.differenceIndex,
        ],
        set: {
          minX: sql`excluded.min_x`,
          minY: sql`excluded.min_y`,
          minZ: sql`excluded.min_z`,
          maxX: sql`excluded.max_x`,
          maxY: sql`excluded.max_y`,
          maxZ: sql`excluded.max_z`,
          note: sql`excluded.note`,
        },
      });
  },
  async readContent(database) {
    const [heads, differences] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: sceneDifferencePuzzles.puzzleId,
          sceneKey: sceneDifferencePuzzles.sceneKey,
        })
        .from(sceneDifferencePuzzles)
        .innerJoin(puzzles, eq(puzzles.id, sceneDifferencePuzzles.puzzleId)),
      database
        .select({
          puzzleId: sceneDifferenceDifferences.puzzleId,
          differenceIndex: sceneDifferenceDifferences.differenceIndex,
          minX: sceneDifferenceDifferences.minX,
          minY: sceneDifferenceDifferences.minY,
          minZ: sceneDifferenceDifferences.minZ,
          maxX: sceneDifferenceDifferences.maxX,
          maxY: sceneDifferenceDifferences.maxY,
          maxZ: sceneDifferenceDifferences.maxZ,
          note: sceneDifferenceDifferences.note,
        })
        .from(sceneDifferenceDifferences),
    ]);
    const differencesOf = groupBy(differences, ({ puzzleId }) => puzzleId);
    return new Map(
      heads.map(({ slug, puzzleId, sceneKey }) => [
        slug,
        {
          sceneKey,
          differences: (differencesOf.get(puzzleId) ?? []).map((row) => ({
            differenceIndex: row.differenceIndex,
            region: {
              min: { x: row.minX, y: row.minY, z: row.minZ },
              max: { x: row.maxX, y: row.maxY, z: row.maxZ },
            },
            note: row.note,
          })),
        },
      ]),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    differences: content.differences.map((difference, differenceIndex) => ({
      ...difference,
      differenceIndex,
    })),
  }),
  async replaceAttemptState(tx, attemptId, { found }) {
    await tx
      .delete(sceneDifferenceAttempts)
      .where(eq(sceneDifferenceAttempts.attemptId, attemptId));
    await tx.insert(sceneDifferenceAttempts).values({ attemptId });
    if (!found.length) return;
    await tx
      .insert(sceneDifferenceAttemptFound)
      .values(found.map((differenceIndex) => ({ attemptId, differenceIndex })));
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(sceneDifferenceAttempts)
      .where(eq(sceneDifferenceAttempts.attemptId, attemptId));
  },
  attemptRoot: sceneDifferenceAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.sceneDifferenceAttempts.findFirst({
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
