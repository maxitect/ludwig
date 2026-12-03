import { and, eq, gte, notInArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { puzzles } from "@/db/schema/core";
import type { PuzzleTypeModule } from "../registry";
import { answerFromAttempt } from "./answer";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  accusationAttemptChoices,
  accusationAttempts,
  accusationFactEliminations,
  accusationFacts,
  accusationOptions,
  accusationPuzzles,
} from "./tables";
import { verifyAccusation } from "./verify";
import { groupBy } from "@/utils/group-by";

/** Moves existing options clear of the positions the content is about to write, so a reorder never collides. */
const POSITION_OFFSET = 1000;

export const accusationModule = {
  schema,
  meta: { key: "accusation" },
  load,
  loadSolution,
  check,
  answerFromAttempt,
  verify: verifyAccusation,
  async upsertContent(tx, puzzleId, { brief, summingUp = null, options, facts }) {
    await tx
      .insert(accusationPuzzles)
      .values({ puzzleId, brief, summingUp })
      .onConflictDoUpdate({
        target: accusationPuzzles.puzzleId,
        set: { brief, summingUp },
      });

    const authored = schema.KINDS.flatMap((kind) =>
      options[kind].map((label, position) => ({
        puzzleId,
        kind,
        position,
        label,
      })),
    );
    await tx.delete(accusationOptions).where(
      and(
        eq(accusationOptions.puzzleId, puzzleId),
        notInArray(
          accusationOptions.label,
          authored.map(({ label }) => label),
        ),
      ),
    );
    await tx
      .update(accusationOptions)
      .set({ position: sql`${accusationOptions.position} + ${POSITION_OFFSET}` })
      .where(eq(accusationOptions.puzzleId, puzzleId));
    const storedOptions = await tx
      .insert(accusationOptions)
      .values(authored)
      .onConflictDoUpdate({
        target: [accusationOptions.puzzleId, accusationOptions.label],
        set: {
          kind: sql`excluded.kind`,
          position: sql`excluded.position`,
        },
      })
      .returning({ id: accusationOptions.id, label: accusationOptions.label });
    const optionId = (label: string) => {
      const option = storedOptions.find((row) => row.label === label);
      if (!option) throw new Error(`Unknown accusation option: ${label}`);
      return option.id;
    };

    const sources = await tx
      .select({
        id: puzzles.id,
        typeKey: puzzles.typeKey,
        slug: puzzles.slug,
      })
      .from(puzzles)
      .where(
        or(
          ...facts.map(({ source }) =>
            and(
              eq(puzzles.typeKey, source.typeKey),
              eq(puzzles.slug, source.slug),
            ),
          ),
        ),
      );
    const sourceId = ({ typeKey, slug }: { typeKey: string; slug: string }) => {
      const source = sources.find(
        (row) => row.typeKey === typeKey && row.slug === slug,
      );
      if (!source) {
        throw new Error(`Accusation source puzzle not found: ${typeKey}/${slug}`);
      }
      return source.id;
    };

    await tx
      .delete(accusationFactEliminations)
      .where(eq(accusationFactEliminations.puzzleId, puzzleId));
    await tx
      .delete(accusationFacts)
      .where(
        and(
          eq(accusationFacts.puzzleId, puzzleId),
          gte(accusationFacts.position, facts.length),
        ),
      );
    const storedFacts = await tx
      .insert(accusationFacts)
      .values(
        facts.map(({ sentence, source }, position) => ({
          puzzleId,
          position,
          sentence,
          sourcePuzzleId: sourceId(source),
        })),
      )
      .onConflictDoUpdate({
        target: [accusationFacts.puzzleId, accusationFacts.position],
        set: {
          sentence: sql`excluded.sentence`,
          sourcePuzzleId: sql`excluded.source_puzzle_id`,
        },
      })
      .returning({ id: accusationFacts.id, position: accusationFacts.position });
    const eliminations = facts.flatMap(({ eliminates }, position) => {
      const fact = storedFacts.find((row) => row.position === position);
      if (!fact) throw new Error(`Accusation fact not stored: ${position}`);
      return eliminates.map((label) => ({
        factId: fact.id,
        optionId: optionId(label),
      }));
    });
    await tx.insert(accusationFactEliminations).values(eliminations);
  },
  async readContent(database) {
    const [heads, options, facts, sources, eliminations] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: accusationPuzzles.puzzleId,
          brief: accusationPuzzles.brief,
          summingUp: accusationPuzzles.summingUp,
        })
        .from(accusationPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, accusationPuzzles.puzzleId)),
      database
        .select({
          puzzleId: accusationOptions.puzzleId,
          id: accusationOptions.id,
          kind: accusationOptions.kind,
          label: accusationOptions.label,
        })
        .from(accusationOptions)
        .orderBy(accusationOptions.position),
      database
        .select({
          puzzleId: accusationFacts.puzzleId,
          id: accusationFacts.id,
          sentence: accusationFacts.sentence,
          sourcePuzzleId: accusationFacts.sourcePuzzleId,
        })
        .from(accusationFacts)
        .orderBy(accusationFacts.position),
      database
        .select({
          id: puzzles.id,
          typeKey: puzzles.typeKey,
          slug: puzzles.slug,
        })
        .from(puzzles),
      database
        .select({
          factId: accusationFactEliminations.factId,
          optionId: accusationFactEliminations.optionId,
        })
        .from(accusationFactEliminations),
    ]);
    const optionsOf = groupBy(options, ({ puzzleId }) => puzzleId);
    const labelOf = new Map(options.map(({ id, label }) => [id, label]));
    const factsOf = groupBy(facts, ({ puzzleId }) => puzzleId);
    const sourceOf = new Map(
      sources.map(({ id, typeKey, slug }) => [id, { typeKey, slug }]),
    );
    const eliminatedBy = groupBy(eliminations, ({ factId }) => factId);
    return new Map(
      heads.map(({ slug, puzzleId, brief, summingUp }) => {
        const puzzleOptions = optionsOf.get(puzzleId) ?? [];
        const labelsOfKind = (kind: schema.Kind) =>
          puzzleOptions.filter((option) => option.kind === kind).map(({ label }) => label);
        return [
          slug,
          {
            brief,
            summingUp,
            options: {
              who: labelsOfKind("who"),
              how: labelsOfKind("how"),
              when: labelsOfKind("when"),
            },
            facts: (factsOf.get(puzzleId) ?? []).flatMap(
              ({ id, sentence, sourcePuzzleId }, position) => {
                const source = sourceOf.get(sourcePuzzleId);
                return source
                  ? [
                      {
                        position,
                        sentence,
                        source,
                        eliminates: (eliminatedBy.get(id) ?? [])
                          .map(({ optionId }) => labelOf.get(optionId) ?? "")
                          .sort(),
                      },
                    ]
                  : [];
              },
            ),
          },
        ];
      }),
    );
  },
  canonicalContent: (content) => ({
    ...content,
    summingUp: content.summingUp ?? null,
    facts: content.facts.map((fact, position) => ({
      ...fact,
      position,
      eliminates: [...fact.eliminates].sort(),
    })),
  }),
  async replaceAttemptState(tx, attemptId, { choices }) {
    await tx
      .delete(accusationAttempts)
      .where(eq(accusationAttempts.attemptId, attemptId));
    await tx.insert(accusationAttempts).values({ attemptId });
    if (!choices.length) return;
    await tx
      .insert(accusationAttemptChoices)
      .values(choices.map((choice) => ({ ...choice, attemptId })));
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(accusationAttempts)
      .where(eq(accusationAttempts.attemptId, attemptId));
  },
  attemptRoot: accusationAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.accusationAttempts.findFirst({
      where: { attemptId },
      columns: {},
      with: { choices: { columns: { kind: true, optionId: true } } },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
