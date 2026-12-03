import { and, eq, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import type { PuzzleTypeModule } from "../registry";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import * as schema from "./schema";
import {
  logicGridAttemptMarks,
  logicGridAttemptStruckClues,
  logicGridAttempts,
  logicGridCategories,
  logicGridClues,
  logicGridItems,
  logicGridPuzzles,
  logicGridSolutionLinks,
} from "./tables";
import { verifyLogicGrid } from "./verify";
import { puzzles } from "@/db/schema/core";
import { groupBy } from "@/utils/group-by";

const tuple = (...values: number[]) => sql`(${sql.join(values, sql`, `)})`;

/** A clue's rule is authoring metadata for `puzzles:verify` and is never stored, so both sides of the seed comparison carry this one. */
const unstoredRule: schema.Rule = { kind: "is", a: "", b: "" };

export const logicGridModule = {
  schema,
  meta: { key: "logic-grid" },
  load,
  loadSolution,
  check,
  verify: verifyLogicGrid,
  async upsertContent(tx, puzzleId, { brief, categories, solution, clues }) {
    await tx
      .insert(logicGridPuzzles)
      .values({ puzzleId, brief })
      .onConflictDoUpdate({
        target: logicGridPuzzles.puzzleId,
        set: { brief: sql`excluded.brief` },
      });
    await tx
      .insert(logicGridCategories)
      .values(categories.map(({ name }, position) => ({ puzzleId, position, name })))
      .onConflictDoUpdate({
        target: [logicGridCategories.puzzleId, logicGridCategories.position],
        set: { name: sql`excluded.name` },
      });

    await tx
      .delete(logicGridSolutionLinks)
      .where(eq(logicGridSolutionLinks.puzzleId, puzzleId));
    const slots = categories.flatMap(({ items }, categoryPosition) =>
      items.map((label, position) => ({ categoryPosition, position, label })),
    );
    await tx.delete(logicGridItems).where(
      and(
        eq(logicGridItems.puzzleId, puzzleId),
        sql`(${logicGridItems.categoryPosition}, ${logicGridItems.position}) not in (${sql.join(
          slots.map(({ categoryPosition, position }) =>
            tuple(categoryPosition, position),
          ),
          sql`, `,
        )})`,
      ),
    );
    const items = await tx
      .insert(logicGridItems)
      .values(slots.map((slot) => ({ ...slot, puzzleId })))
      .onConflictDoUpdate({
        target: [
          logicGridItems.puzzleId,
          logicGridItems.categoryPosition,
          logicGridItems.position,
        ],
        set: { label: sql`excluded.label` },
      })
      .returning({
        id: logicGridItems.id,
        categoryPosition: logicGridItems.categoryPosition,
        label: logicGridItems.label,
      });
    await tx.delete(logicGridCategories).where(
      and(
        eq(logicGridCategories.puzzleId, puzzleId),
        notInArray(
          logicGridCategories.position,
          categories.map((_, position) => position),
        ),
      ),
    );

    const idOf = (category: number, label: string) => {
      const item = items.find(
        (row) => row.categoryPosition === category && row.label === label,
      );
      if (!item) throw new Error(`Unknown item "${label}"`);
      return item.id;
    };
    await tx
      .update(logicGridClues)
      .set({ isFalse: false })
      .where(eq(logicGridClues.puzzleId, puzzleId));
    await tx.delete(logicGridClues).where(
      and(
        eq(logicGridClues.puzzleId, puzzleId),
        notInArray(
          logicGridClues.position,
          clues.map((_, position) => position),
        ),
      ),
    );
    await tx
      .insert(logicGridClues)
      .values(
        clues.map(({ content, isFalse, speaker }, position) => ({
          puzzleId,
          position,
          content,
          isFalse: Boolean(isFalse),
          speakerItemId: speaker ? idOf(0, speaker) : null,
        })),
      )
      .onConflictDoUpdate({
        target: [logicGridClues.puzzleId, logicGridClues.position],
        set: {
          content: sql`excluded.content`,
          isFalse: sql`excluded.is_false`,
          speakerItemId: sql`excluded.speaker_item_id`,
        },
      });

    await tx.insert(logicGridSolutionLinks).values(
      solution.flatMap((row) =>
        row.slice(1).map((label, offset) => ({
          puzzleId,
          itemAId: idOf(0, row[0]),
          itemBId: idOf(offset + 1, label),
        })),
      ),
    );
  },
  async readContent(database) {
    const [heads, categories, items, clues, links] = await Promise.all([
      database
        .select({
          slug: puzzles.slug,
          puzzleId: logicGridPuzzles.puzzleId,
          brief: logicGridPuzzles.brief,
        })
        .from(logicGridPuzzles)
        .innerJoin(puzzles, eq(puzzles.id, logicGridPuzzles.puzzleId)),
      database
        .select({
          puzzleId: logicGridCategories.puzzleId,
          name: logicGridCategories.name,
        })
        .from(logicGridCategories)
        .orderBy(logicGridCategories.position),
      database
        .select({
          puzzleId: logicGridItems.puzzleId,
          id: logicGridItems.id,
          categoryPosition: logicGridItems.categoryPosition,
          label: logicGridItems.label,
        })
        .from(logicGridItems)
        .orderBy(logicGridItems.categoryPosition, logicGridItems.position),
      database
        .select({
          puzzleId: logicGridClues.puzzleId,
          content: logicGridClues.content,
          isFalse: logicGridClues.isFalse,
          speakerItemId: logicGridClues.speakerItemId,
        })
        .from(logicGridClues)
        .orderBy(logicGridClues.position),
      database
        .select({
          puzzleId: logicGridSolutionLinks.puzzleId,
          itemAId: logicGridSolutionLinks.itemAId,
          itemBId: logicGridSolutionLinks.itemBId,
        })
        .from(logicGridSolutionLinks),
    ]);
    const categoriesOf = groupBy(categories, ({ puzzleId }) => puzzleId);
    const itemsOf = groupBy(items, ({ puzzleId }) => puzzleId);
    const cluesOf = groupBy(clues, ({ puzzleId }) => puzzleId);
    const linksOf = groupBy(links, ({ puzzleId }) => puzzleId);
    const itemOf = new Map(items.map((item) => [item.id, item]));
    return new Map(
      heads.map(({ slug, puzzleId, brief }) => {
        const puzzleItems = itemsOf.get(puzzleId) ?? [];
        const partners = groupBy(linksOf.get(puzzleId) ?? [], ({ itemAId }) => itemAId);
        return [
          slug,
          {
            brief,
            categories: (categoriesOf.get(puzzleId) ?? []).map(({ name }, position) => ({
              name,
              items: puzzleItems
                .filter(({ categoryPosition }) => categoryPosition === position)
                .map(({ label }) => label),
            })),
            solution: puzzleItems
              .filter(({ categoryPosition }) => categoryPosition === 0)
              .map((first) => [
                first.label,
                ...(partners.get(first.id) ?? [])
                  .flatMap(({ itemBId }) => itemOf.get(itemBId) ?? [])
                  .sort((a, b) => a.categoryPosition - b.categoryPosition)
                  .map(({ label }) => label),
              ]),
            clues: (cluesOf.get(puzzleId) ?? []).map(
              ({ content, isFalse, speakerItemId }, position) => ({
                position,
                content,
                isFalse,
                ...(speakerItemId && { speaker: itemOf.get(speakerItemId)?.label }),
                rule: unstoredRule,
              }),
            ),
          },
        ];
      }),
    );
  },
  canonicalContent: ({ categories, solution, clues, ...content }) => {
    const firstItems = categories[0]?.items ?? [];
    return {
      ...content,
      categories,
      solution: [...solution].sort(
        (a, b) => firstItems.indexOf(a[0]) - firstItems.indexOf(b[0]),
      ),
      clues: clues.map((clue, position) => ({
        ...clue,
        position,
        isFalse: Boolean(clue.isFalse),
        rule: unstoredRule,
      })),
    };
  },
  async replaceAttemptState(
    tx,
    attemptId,
    { marks, struckClues, falseCluePosition },
  ) {
    await tx
      .delete(logicGridAttempts)
      .where(eq(logicGridAttempts.attemptId, attemptId));
    await tx
      .insert(logicGridAttempts)
      .values({ attemptId, falseCluePosition });
    if (marks.length) {
      await tx
        .insert(logicGridAttemptMarks)
        .values(marks.map((mark) => ({ ...mark, attemptId })));
    }
    if (struckClues.length) {
      await tx
        .insert(logicGridAttemptStruckClues)
        .values(struckClues.map((clue) => ({ ...clue, attemptId })));
    }
  },
  async clearAttemptState(attemptId) {
    await db
      .delete(logicGridAttempts)
      .where(eq(logicGridAttempts.attemptId, attemptId));
  },
  attemptRoot: logicGridAttempts,
  async loadAttemptState(attemptId) {
    const attempt = await db.query.logicGridAttempts.findFirst({
      where: { attemptId },
      columns: { falseCluePosition: true },
      with: {
        marks: { columns: { itemAId: true, itemBId: true, mark: true } },
        struckClues: { columns: { cluePosition: true } },
      },
    });
    return attempt ? schema.attemptSchema.parse(attempt) : null;
  },
} satisfies PuzzleTypeModule<typeof schema, schema.Solution>;
