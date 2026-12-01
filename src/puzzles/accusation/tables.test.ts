import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import {
  createTestUser,
  deleteTestUsers,
  pgError,
  pgErrorCode,
  rolledBack,
  type Tx,
} from "@/db/integrity/harness";
import {
  accusationAttemptChoices,
  accusationAttempts,
  accusationFactEliminations,
  accusationFacts,
  accusationOptions,
  accusationPuzzles,
  attempts,
  puzzles,
} from "@/db/schema";
import { fixtureContent } from "./fixture";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import { accusationModule } from "./module";
import { contentSchema, payloadSchema } from "./schema";

afterAll(deleteTestUsers);

const SLUG_PREFIX = "t182-";

async function ensureTypes(tx: Tx) {
  await tx.execute(
    sql`insert into puzzle_categories (key, name, sort) values ('accusation-test', 'at', 99) on conflict (key) do nothing`,
  );
  await tx.execute(sql`
    insert into puzzle_types (key, category_key, name, description, subtype_table, sort)
    values ('accusation', 'accusation-test', 'accusation', 'accusation', 'accusation_puzzles', 1),
           ('anagram', 'accusation-test', 'an', 'an', 'anagram_puzzles', 2)
    on conflict (key) do nothing
  `);
}

async function insertPuzzle(tx: Tx, typeKey: string, slug: string) {
  const [row] = await tx
    .insert(puzzles)
    .values({ typeKey, slug: `${SLUG_PREFIX}${slug}`, title: slug, difficulty: 1 })
    .returning({ id: puzzles.id });
  return row.id;
}

async function withPuzzle(tx: Tx, slug = "one") {
  await ensureTypes(tx);
  const puzzleId = await insertPuzzle(tx, "accusation", slug);
  await tx.insert(accusationPuzzles).values({ puzzleId, brief: "A brief." });
  const sourceId = await insertPuzzle(tx, "anagram", `${slug}-source`);
  return { puzzleId, sourceId };
}

async function insertOption(
  tx: Tx,
  puzzleId: string,
  kind: "who" | "how" | "when",
  position: number,
  label: string,
) {
  const [row] = await tx
    .insert(accusationOptions)
    .values({ puzzleId, kind, position, label })
    .returning({ id: accusationOptions.id });
  return row.id;
}

describe("accusation options", () => {
  it("rejects a fourth kind", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const { puzzleId } = await withPuzzle(tx);
        await tx.execute(
          sql`insert into accusation_options (puzzle_id, kind, position, label) values (${puzzleId}, 'why', 0, 'Because')`,
        );
      }),
    ).toBe("22P02");
  });

  it("rejects a repeated position or label", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const { puzzleId } = await withPuzzle(tx);
        await insertOption(tx, puzzleId, "who", 0, "Pell");
        await insertOption(tx, puzzleId, "who", 0, "Marsh");
      }),
    ).toBe("23505");
    expect(
      await pgErrorCode(async (tx) => {
        const { puzzleId } = await withPuzzle(tx);
        await insertOption(tx, puzzleId, "who", 0, "Pell");
        await insertOption(tx, puzzleId, "how", 0, "Pell");
      }),
    ).toBe("23505");
  });

  it("accepts the same position under different kinds", async () => {
    expect(
      await pgError(async (tx) => {
        const { puzzleId } = await withPuzzle(tx);
        await insertOption(tx, puzzleId, "who", 0, "Pell");
        await insertOption(tx, puzzleId, "how", 0, "The cord");
      }),
    ).toBeUndefined();
  });

  it("rejects an empty or over-long brief", async () => {
    for (const brief of ["", "x".repeat(281)]) {
      expect(
        await pgErrorCode(async (tx) => {
          await ensureTypes(tx);
          const puzzleId = await insertPuzzle(tx, "accusation", "brief");
          await tx.insert(accusationPuzzles).values({ puzzleId, brief });
        }),
      ).toBe("23514");
    }
  });

  it("accepts no summing-up or a short one, and rejects an empty or over-long one", async () => {
    const insert = (summingUp: string | null) => async (tx: Tx) => {
      await ensureTypes(tx);
      const puzzleId = await insertPuzzle(tx, "accusation", "summing-up");
      await tx
        .insert(accusationPuzzles)
        .values({ puzzleId, brief: "A brief.", summingUp });
    };
    for (const summingUp of [null, "She came up in the lift."]) {
      expect(await pgErrorCode(insert(summingUp))).toBeUndefined();
    }
    for (const summingUp of ["", "x".repeat(2001)]) {
      expect(await pgErrorCode(insert(summingUp))).toBe("23514");
    }
  });
});

describe("accusation facts and eliminations", () => {
  it("rejects a fact whose source puzzle does not exist", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const { puzzleId } = await withPuzzle(tx);
        await tx.insert(accusationFacts).values({
          puzzleId,
          position: 0,
          sentence: "A fact.",
          sourcePuzzleId: sql`pg_catalog.gen_random_uuid()`,
        });
      }),
    ).toBe("23503");
  });

  it("rejects an elimination of another puzzle's option", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const first = await withPuzzle(tx, "first");
        const second = await withPuzzle(tx, "second");
        const [fact] = await tx
          .insert(accusationFacts)
          .values({
            puzzleId: first.puzzleId,
            position: 0,
            sentence: "A fact.",
            sourcePuzzleId: first.sourceId,
          })
          .returning({ id: accusationFacts.id });
        const foreign = await insertOption(tx, second.puzzleId, "who", 0, "Pell");
        await tx.insert(accusationFactEliminations).values({
          puzzleId: first.puzzleId,
          factId: fact.id,
          optionId: foreign,
        });
      }),
    ).toBe("23503");
  });

  it("accepts an elimination of the same puzzle's option", async () => {
    expect(
      await pgError(async (tx) => {
        const { puzzleId, sourceId } = await withPuzzle(tx);
        const [fact] = await tx
          .insert(accusationFacts)
          .values({ puzzleId, position: 0, sentence: "A fact.", sourcePuzzleId: sourceId })
          .returning({ id: accusationFacts.id });
        const optionId = await insertOption(tx, puzzleId, "who", 0, "Pell");
        await tx
          .insert(accusationFactEliminations)
          .values({ puzzleId, factId: fact.id, optionId });
      }),
    ).toBeUndefined();
  });

  it("fills puzzle_id on an elimination from its fact", async () => {
    const stored = await rolledBack(async (tx) => {
      const { puzzleId, sourceId } = await withPuzzle(tx);
      const [fact] = await tx
        .insert(accusationFacts)
        .values({ puzzleId, position: 0, sentence: "A fact.", sourcePuzzleId: sourceId })
        .returning({ id: accusationFacts.id });
      const optionId = await insertOption(tx, puzzleId, "who", 0, "Pell");
      const [row] = await tx
        .insert(accusationFactEliminations)
        .values({ factId: fact.id, optionId })
        .returning({ puzzleId: accusationFactEliminations.puzzleId });
      return { filled: row.puzzleId, expected: puzzleId };
    });
    expect(stored.filled).toBe(stored.expected);
  });

  it("rejects an elimination whose puzzle_id is not its fact's", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const first = await withPuzzle(tx, "first");
        const second = await withPuzzle(tx, "second");
        const [fact] = await tx
          .insert(accusationFacts)
          .values({
            puzzleId: first.puzzleId,
            position: 0,
            sentence: "A fact.",
            sourcePuzzleId: first.sourceId,
          })
          .returning({ id: accusationFacts.id });
        const foreign = await insertOption(tx, second.puzzleId, "who", 0, "Pell");
        await tx.insert(accusationFactEliminations).values({
          puzzleId: second.puzzleId,
          factId: fact.id,
          optionId: foreign,
        });
      }),
    ).toBe("23503");
  });

  it("rejects a repeated fact position", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const { puzzleId, sourceId } = await withPuzzle(tx);
        const fact = { puzzleId, position: 0, sentence: "A.", sourcePuzzleId: sourceId };
        await tx.insert(accusationFacts).values([fact, fact]);
      }),
    ).toBe("23505");
  });
});

describe("accusation attempts", () => {
  let userId: string;

  async function attemptFor(tx: Tx, puzzleId: string) {
    userId ??= await createTestUser("t182");
    const [attempt] = await tx
      .insert(attempts)
      .values({ userId, puzzleId })
      .returning({ id: attempts.id });
    return attempt;
  }

  it("fills puzzle_id on the attempt and its choices", async () => {
    const stored = await rolledBack(async (tx) => {
      const { puzzleId } = await withPuzzle(tx);
      const option = await insertOption(tx, puzzleId, "who", 0, "Pell");
      const attempt = await attemptFor(tx, puzzleId);
      await tx.insert(accusationAttempts).values({ attemptId: attempt.id });
      await tx.insert(accusationAttemptChoices).values({
        attemptId: attempt.id,
        kind: "who",
        optionId: option,
      });
      const [row] = await tx
        .select({ puzzleId: accusationAttemptChoices.puzzleId })
        .from(accusationAttemptChoices)
        .where(eq(accusationAttemptChoices.attemptId, attempt.id));
      return { choice: row.puzzleId, expected: puzzleId };
    });
    expect(stored.choice).toBe(stored.expected);
  });

  it("rejects a choice of the wrong kind", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const { puzzleId } = await withPuzzle(tx);
        const how = await insertOption(tx, puzzleId, "how", 0, "The cord");
        const attempt = await attemptFor(tx, puzzleId);
        await tx.insert(accusationAttempts).values({ attemptId: attempt.id });
        await tx.insert(accusationAttemptChoices).values({
          attemptId: attempt.id,
          kind: "who",
          optionId: how,
        });
      }),
    ).toBe("23503");
  });

  it("rejects a choice of another puzzle's option", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const first = await withPuzzle(tx, "first");
        const second = await withPuzzle(tx, "second");
        const foreign = await insertOption(tx, second.puzzleId, "who", 0, "Pell");
        const attempt = await attemptFor(tx, first.puzzleId);
        await tx.insert(accusationAttempts).values({ attemptId: attempt.id });
        await tx.insert(accusationAttemptChoices).values({
          attemptId: attempt.id,
          kind: "who",
          optionId: foreign,
        });
      }),
    ).toBe("23503");
  });

  it("rejects a second choice of one kind", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const { puzzleId } = await withPuzzle(tx);
        const a = await insertOption(tx, puzzleId, "who", 0, "Pell");
        const b = await insertOption(tx, puzzleId, "who", 1, "Marsh");
        const attempt = await attemptFor(tx, puzzleId);
        await tx.insert(accusationAttempts).values({ attemptId: attempt.id });
        await tx.insert(accusationAttemptChoices).values([
          { attemptId: attempt.id, kind: "who", optionId: a },
          { attemptId: attempt.id, kind: "who", optionId: b },
        ]);
      }),
    ).toBe("23505");
  });

  it("replaceAttemptState replaces the choices and loadAttemptState reads them back", async () => {
    const state = await rolledBack(async (tx) => {
      const { puzzleId } = await withPuzzle(tx);
      const who = await insertOption(tx, puzzleId, "who", 0, "Pell");
      const how = await insertOption(tx, puzzleId, "how", 0, "The cord");
      const attempt = await attemptFor(tx, puzzleId);
      await accusationModule.replaceAttemptState(tx, attempt.id, {
        choices: [
          { kind: "who", optionId: who },
          { kind: "how", optionId: how },
        ],
      });
      await accusationModule.replaceAttemptState(tx, attempt.id, {
        choices: [{ kind: "how", optionId: how }],
      });
      return tx
        .select({ kind: accusationAttemptChoices.kind })
        .from(accusationAttemptChoices)
        .where(eq(accusationAttemptChoices.attemptId, attempt.id));
    });
    expect(state).toEqual([{ kind: "how" }]);
  });
});

describe("the module over a committed puzzle", () => {
  afterAll(async () => {
    await db.delete(puzzles).where(eq(puzzles.slug, `${SLUG_PREFIX}leak-test`));
    await db.delete(puzzles).where(sql`${puzzles.slug} like ${`${SLUG_PREFIX}%`}`);
    await db.execute(
      sql`delete from puzzle_types where key in ('accusation', 'anagram') and category_key = 'accusation-test'`,
    );
    await db.execute(
      sql`delete from puzzle_categories where key = 'accusation-test'`,
    );
  });

  async function seed(content: ReturnType<typeof contentSchema.parse>) {
    return db.transaction(async (tx) => {
      await ensureTypes(tx);
      const existing = await tx
        .select({ id: puzzles.id })
        .from(puzzles)
        .where(eq(puzzles.slug, `${SLUG_PREFIX}leak-test`));
      const puzzleId =
        existing[0]?.id ?? (await insertPuzzle(tx, "accusation", "leak-test"));
      for (const step of ["step-1", "step-2", "step-3"]) {
        const found = await tx
          .select({ id: puzzles.id })
          .from(puzzles)
          .where(eq(puzzles.slug, `${SLUG_PREFIX}${step}`));
        if (found.length) continue;
        const sourceId = await insertPuzzle(tx, "accusation", step);
        await tx
          .insert(accusationPuzzles)
          .values({ puzzleId: sourceId, brief: "A source." });
      }
      await accusationModule.upsertContent(tx, puzzleId, content);
      return puzzleId;
    });
  }

  const content = contentSchema.parse({
    ...fixtureContent,
    facts: fixtureContent.facts.map((fact) => ({
      ...fact,
      source: {
        typeKey: "accusation",
        slug: `${SLUG_PREFIX}${fact.source.slug}`,
      },
    })),
  });

  it("serves a payload with nothing the solution holds", async () => {
    const puzzleId = await seed(content);
    const payload = await load(puzzleId);

    expect(payloadSchema.strict().safeParse(payload).success).toBe(true);
    expect(
      payloadSchema
        .strict()
        .safeParse({ ...payload, facts: [], eliminations: [] }).success,
    ).toBe(false);
    expect(Object.keys(payload).toSorted()).toEqual(["brief", "options"]);
    expect(Object.keys(payload.options[0]).toSorted()).toEqual([
      "id",
      "kind",
      "label",
    ]);
    const json = JSON.stringify(payload);
    for (const { sentence } of content.facts) {
      expect(json).not.toContain(sentence);
    }
    for (const key of ["eliminat", "factId", "sourcePuzzle", "position"]) {
      expect(json).not.toContain(key);
    }
    expect(
      payload.options.map(({ kind, label }) => `${kind}:${label}`),
    ).toEqual([
      ...content.options.who.map((label) => `who:${label}`),
      ...content.options.how.map((label) => `how:${label}`),
      ...content.options.when.map((label) => `when:${label}`),
    ].toSorted((a, b) => kindRank(a) - kindRank(b)));
  });

  it("solves from the stored solution and keeps ids across a re-seed", async () => {
    const puzzleId = await seed(content);
    const first = await load(puzzleId);
    const reordered = contentSchema.parse({
      ...content,
      options: {
        ...content.options,
        who: [...content.options.who].reverse(),
      },
    });
    await seed(reordered);
    const second = await load(puzzleId);
    const idOf = (payload: typeof first, label: string) =>
      payload.options.find((option) => option.label === label)?.id;
    for (const label of content.options.who) {
      expect(idOf(second, label)).toBe(idOf(first, label));
    }
    expect(second.options.filter(({ kind }) => kind === "who")[0].label).toBe(
      "Ives",
    );

    const solution = await loadSolution(puzzleId);
    expect(solution.facts).toHaveLength(content.facts.length);
    const answer = {
      who: idOf(second, "Dunn")!,
      how: idOf(second, "The cord")!,
      when: idOf(second, "Eight")!,
    };
    expect(accusationModule.check(second, solution, answer).correct).toBe(true);
    expect(
      accusationModule.check(second, solution, { ...answer, when: idOf(second, "Ten")! }),
    ).toEqual({ correct: false });
    await seed(content);
  });

  it("keeps the summing-up for the solution only, and clears it when the content drops it", async () => {
    const summingUp = "Dunn had the cord, and nobody else was in at eight.";
    const puzzleId = await seed({ ...content, summingUp });
    expect(JSON.stringify(await load(puzzleId))).not.toContain(summingUp);
    const solution = await loadSolution(puzzleId);
    expect(solution.summingUp).toBe(summingUp);
    await seed(content);
    expect((await loadSolution(puzzleId)).summingUp).toBeNull();
  });

  it("fails the seed when a content change removes an option an attempt chose", async () => {
    const puzzleId = await seed(content);
    const payload = await load(puzzleId);
    const userId = await createTestUser("t182-seed");
    const dunn = payload.options.find(({ label }) => label === "Dunn")!;
    const [attempt] = await db
      .insert(attempts)
      .values({ userId, puzzleId })
      .returning({ id: attempts.id });
    await db.transaction((tx) =>
      accusationModule.replaceAttemptState(tx, attempt.id, {
        choices: [{ kind: "who", optionId: dunn.id }],
      }),
    );
    const without = contentSchema.parse({
      ...content,
      options: { ...content.options, who: content.options.who.filter((l) => l !== "Dunn") },
    });
    await expect(seed(without)).rejects.toThrow();
    expect(await accusationModule.loadAttemptState(attempt.id)).toEqual({
      choices: [{ kind: "who", optionId: dunn.id }],
    });
    await accusationModule.clearAttemptState(attempt.id);
    expect(await accusationModule.loadAttemptState(attempt.id)).toBeNull();
  });
});

const kindRank = (entry: string) =>
  ["who", "how", "when"].indexOf(entry.split(":")[0]);
