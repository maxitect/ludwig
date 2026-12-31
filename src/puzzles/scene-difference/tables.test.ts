import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import {
  createTestUser,
  deleteTestUsers,
  forceDeferred,
  pgError,
  pgErrorCode,
  rolledBack,
  type Tx,
} from "@/db/integrity/harness";
import {
  attempts,
  puzzleCategories,
  puzzleTypes,
  puzzles,
  sceneDifferenceAttemptFound,
  sceneDifferenceAttempts,
  sceneDifferenceDifferences,
  sceneDifferencePuzzles,
} from "@/db/schema";
import { check } from "./check";
import { rayToCentre } from "./derive";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import { sceneDifferenceModule } from "./module";
import { payloadSchema, type Content } from "./schema";
import { scenes } from "./scenes/all";

const differences = Array.from({ length: 5 }, (_, i) => ({
  region: { min: { x: i * 500 - 2400, y: 0, z: -1000 }, max: { x: i * 500 - 2000, y: 400, z: -600 } },
  note: `Note ${i}: the thing that changed.`,
}));
const content: Content = { sceneKey: "fixture-box-room", differences };
const subtype = { sceneKey: content.sceneKey };
const row = { minX: 0, minY: 0, minZ: 0, maxX: 10, maxY: 10, maxZ: 10, note: "a note" };

async function ensureTypes(tx: Tx) {
  await tx.execute(
    sql`insert into puzzle_categories (key, name, sort) values ('sc-test', 'sc', 99) on conflict (key) do nothing`,
  );
  await tx.execute(sql`
    insert into puzzle_types (key, category_key, name, description, subtype_table, sort)
    values ('scene-difference', 'sc-test', 'sc', 'sc', 'scene_difference_puzzles', 1),
           ('other', 'sc-test', 'other', 'other', 'zz_other_puzzles', 2)
    on conflict (key) do nothing
  `);
}

async function insertPuzzle(tx: Tx, typeKey: string, slug = "one") {
  await ensureTypes(tx);
  const [inserted] = await tx
    .insert(puzzles)
    .values({ typeKey, slug, title: slug, difficulty: 1 })
    .returning({ id: puzzles.id });
  return inserted.id;
}

describe("scene_difference_puzzles integrity", () => {
  it("stores only the scene key", async () => {
    const rows = await db.execute(sql`
      select column_name from information_schema.columns
      where table_name = 'scene_difference_puzzles' order by ordinal_position
    `);
    expect(rows.rows.map((r) => r.column_name)).toEqual(["puzzle_id", "type_key", "scene_key"]);
  });

  it("creates no json or array columns", async () => {
    const rows = await db.execute(sql`
      select table_name, data_type from information_schema.columns
      where table_name like 'scene_difference%' and data_type in ('jsonb', 'json', 'ARRAY')
    `);
    expect(rows.rows).toHaveLength(0);
  });

  it("stores every coordinate as an integer", async () => {
    const rows = await db.execute(sql`
      select column_name, data_type from information_schema.columns
      where table_name = 'scene_difference_differences' and column_name like 'm%'
      order by ordinal_position
    `);
    expect(rows.rows).toEqual(
      ["min_x", "min_y", "min_z", "max_x", "max_y", "max_z"].map((column_name) => ({ column_name, data_type: "integer" })),
    );
  });

  it("rejects a subtype row for a puzzle of another type", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await insertPuzzle(tx, "other");
        await tx.insert(sceneDifferencePuzzles).values({ ...subtype, puzzleId });
      }),
    ).toBe("23503");
  });

  it("rejects a scene-difference puzzle with no subtype row at commit", async () => {
    const error = await pgError(async (tx) => {
      await insertPuzzle(tx, "scene-difference");
      await forceDeferred(tx);
    });
    expect(error?.code).toBe("23000");
    expect(error?.message).toMatch(/has no row in scene_difference_puzzles/);
  });

  it("accepts a valid supertype and subtype pair", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await insertPuzzle(tx, "scene-difference");
        await tx.insert(sceneDifferencePuzzles).values({ ...subtype, puzzleId });
        await forceDeferred(tx);
      }),
    ).toBeUndefined();
  });

  it("rejects an empty scene key", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await insertPuzzle(tx, "scene-difference");
        await tx.insert(sceneDifferencePuzzles).values({ sceneKey: "", puzzleId });
      }),
    ).toBe("23514");
  });
});

describe("scene_difference_differences integrity", () => {
  async function insertDifferences(rows: (Partial<typeof row> & { differenceIndex: number })[]) {
    return pgError(async (tx) => {
      const puzzleId = await insertPuzzle(tx, "scene-difference");
      await tx.insert(sceneDifferencePuzzles).values({ ...subtype, puzzleId });
      await tx.insert(sceneDifferenceDifferences).values(rows.map((r) => ({ ...row, ...r, puzzleId })));
    });
  }

  it.each([
    ["difference_index 15", { differenceIndex: 15 }, "difference_index_check"],
    ["difference_index -1", { differenceIndex: -1 }, "difference_index_check"],
    ["min_x equal to max_x", { differenceIndex: 0, minX: 10 }, "x_check"],
    ["min_y above max_y", { differenceIndex: 0, minY: 11 }, "y_check"],
    ["min_z above max_z", { differenceIndex: 0, minZ: 20 }, "z_check"],
    ["an empty note", { differenceIndex: 0, note: "" }, "note_check"],
  ])("rejects %s", async (_label, r, constraint) => {
    const error = await insertDifferences([r]);
    expect(error?.code).toBe("23514");
    expect(error?.message).toContain(`scene_difference_differences_${constraint}`);
  });

  it("accepts negative coordinates, the indexes 0 and 14, and rejects a duplicate index", async () => {
    expect(
      (await insertDifferences([{ differenceIndex: 0, minX: -500, minZ: -500 }, { differenceIndex: 14 }]))?.code,
    ).toBeUndefined();
    expect((await insertDifferences([{ differenceIndex: 0 }, { differenceIndex: 0 }]))?.code).toBe("23505");
  });

  it("rejects a difference for a puzzle that has no subtype row", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        const puzzleId = await insertPuzzle(tx, "scene-difference");
        await tx.insert(sceneDifferenceDifferences).values({ ...row, puzzleId, differenceIndex: 0 });
      }),
    ).toBe("23503");
  });
});

describe("scene-difference module", () => {
  let puzzleId: string;
  let userId: string;
  const insertedTypes: string[] = [];

  beforeAll(async () => {
    await db.insert(puzzleCategories).values({ key: "sc-test", name: "sc", sort: 99 }).onConflictDoNothing();
    const added = await db
      .insert(puzzleTypes)
      .values({
        key: "scene-difference",
        categoryKey: "sc-test",
        name: "sc",
        description: "sc",
        subtypeTable: "scene_difference_puzzles",
        sort: 1,
      })
      .onConflictDoNothing()
      .returning({ key: puzzleTypes.key });
    insertedTypes.push(...added.map((r) => r.key));
    puzzleId = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(puzzles)
        .values({ typeKey: "scene-difference", slug: "t236-module", title: "t236", difficulty: 1 })
        .returning({ id: puzzles.id });
      await sceneDifferenceModule.upsertContent(tx, inserted.id, content);
      return inserted.id;
    });
    userId = await createTestUser("t236mod");
  });

  afterAll(async () => {
    await db.delete(puzzles).where(sql`${puzzles.slug} like 't236-%'`);
    for (const key of insertedTypes) {
      await db.delete(puzzleTypes).where(eq(puzzleTypes.key, key));
    }
    await deleteTestUsers();
  });

  it("loads a payload that parses strictly and holds no region or note", async () => {
    const payload = await load(puzzleId);
    expect(payloadSchema.strict().parse(payload)).toEqual(payload);
    expect(payload).toEqual({ puzzleId, sceneKey: content.sceneKey, differenceCount: differences.length });
    const text = JSON.stringify(payload);
    expect(text).not.toMatch(/region|note|min|max|index/i);
    for (const { note } of differences) expect(text).not.toContain(note);
  });

  it("rejects a payload that carries a region or a note", async () => {
    const payload = await load(puzzleId);
    expect(payloadSchema.safeParse({ ...payload, regions: [] }).success).toBe(false);
    expect(payloadSchema.safeParse({ ...payload, differences }).success).toBe(false);
    expect(payloadSchema.safeParse({ ...payload, notes: ["a"] }).success).toBe(false);
    expect(payloadSchema.safeParse({ ...payload, note: "a" }).success).toBe(false);
  });

  it("loads the regions and notes in index order and checks rays against them", async () => {
    const [payload, solution] = await Promise.all([load(puzzleId), loadSolution(puzzleId)]);
    expect(solution).toEqual(differences.map(({ region, note }, index) => ({ index, region, note })));
    const scene = scenes[content.sceneKey];
    const rays = differences.map(({ region }) => rayToCentre(scene, region));
    expect(check(payload, solution, { rays }).correct).toBe(true);
    expect(check(payload, solution, { rays: rays.slice(1) }).correct).toBe(false);
  });

  it("reads back what it wrote, so the seed can skip an unchanged file", async () => {
    const stored = (await sceneDifferenceModule.readContent(db)).get("t236-module");
    expect(stored).toEqual(sceneDifferenceModule.canonicalContent(content));
  });

  it("re-seeds in place, dropping only the differences past the new list", async () => {
    await db.transaction((tx) =>
      sceneDifferenceModule.upsertContent(tx, puzzleId, { sceneKey: content.sceneKey, differences: differences.slice(0, 3) }),
    );
    expect((await loadSolution(puzzleId)).map(({ index }) => index)).toEqual([0, 1, 2]);
    await db.transaction((tx) => sceneDifferenceModule.upsertContent(tx, puzzleId, content));
    expect(await loadSolution(puzzleId)).toHaveLength(differences.length);
  });

  it("replaces, reads back and clears the attempt state", async () => {
    const [attempt] = await db.insert(attempts).values({ userId, puzzleId }).returning({ id: attempts.id });
    expect(await sceneDifferenceModule.loadAttemptState(attempt.id)).toBeNull();
    await db.transaction((tx) => sceneDifferenceModule.replaceAttemptState(tx, attempt.id, { found: [4, 0, 2] }));
    await db.transaction((tx) => sceneDifferenceModule.replaceAttemptState(tx, attempt.id, { found: [3, 1] }));
    expect(await sceneDifferenceModule.loadAttemptState(attempt.id)).toEqual({ found: [1, 3] });
    await db.transaction((tx) => sceneDifferenceModule.replaceAttemptState(tx, attempt.id, { found: [] }));
    expect(await sceneDifferenceModule.loadAttemptState(attempt.id)).toEqual({ found: [] });
    await sceneDifferenceModule.clearAttemptState(attempt.id);
    expect(await sceneDifferenceModule.loadAttemptState(attempt.id)).toBeNull();
  });

  it("rejects a saved find for a difference the puzzle does not have", async () => {
    const error = await pgError(async (tx) => {
      await tx.delete(attempts).where(eq(attempts.userId, userId));
      const [attempt] = await tx.insert(attempts).values({ userId, puzzleId }).returning({ id: attempts.id });
      await sceneDifferenceModule.replaceAttemptState(tx, attempt.id, { found: [differences.length] });
    });
    expect(error?.code).toBe("23503");
    expect(error?.message).toMatch(/scene_difference_attempt_found_difference_fk/);
  });

  describe("attempt tables", () => {
    async function startAttempt(tx: Tx) {
      await tx.delete(attempts).where(eq(attempts.userId, userId));
      const [attempt] = await tx.insert(attempts).values({ userId, puzzleId }).returning({ id: attempts.id });
      await tx.insert(sceneDifferenceAttempts).values({ attemptId: attempt.id });
      return attempt.id;
    }

    it("fills puzzle_id on the attempt and the found row from the attempt", async () => {
      const rows = await rolledBack(async (tx) => {
        const attemptId = await startAttempt(tx);
        await tx.insert(sceneDifferenceAttemptFound).values({ attemptId, differenceIndex: 1 });
        return {
          attempt: await tx
            .select({ puzzleId: sceneDifferenceAttempts.puzzleId })
            .from(sceneDifferenceAttempts)
            .where(eq(sceneDifferenceAttempts.attemptId, attemptId)),
          found: await tx
            .select({ puzzleId: sceneDifferenceAttemptFound.puzzleId })
            .from(sceneDifferenceAttemptFound)
            .where(eq(sceneDifferenceAttemptFound.attemptId, attemptId)),
        };
      });
      expect(rows.attempt).toEqual([{ puzzleId }]);
      expect(rows.found).toEqual([{ puzzleId }]);
    });

    it("rejects a duplicate find", async () => {
      expect(
        await pgErrorCode(async (tx) => {
          const attemptId = await startAttempt(tx);
          await tx.insert(sceneDifferenceAttemptFound).values([
            { attemptId, differenceIndex: 2 },
            { attemptId, differenceIndex: 2 },
          ]);
        }),
      ).toBe("23505");
    });

    it("rejects an explicit puzzle_id that is not the attempt's", async () => {
      expect(
        await pgErrorCode(async (tx) => {
          const attemptId = await startAttempt(tx);
          await tx
            .insert(sceneDifferenceAttemptFound)
            .values({ attemptId, puzzleId: crypto.randomUUID(), differenceIndex: 0 });
        }),
      ).toBe("23503");
    });

    it("rejects deleting a difference that an attempt has found", async () => {
      expect(
        await pgErrorCode(async (tx) => {
          const attemptId = await startAttempt(tx);
          await tx.insert(sceneDifferenceAttemptFound).values({ attemptId, differenceIndex: 3 });
          await tx.delete(sceneDifferenceDifferences).where(eq(sceneDifferenceDifferences.puzzleId, puzzleId));
        }),
      ).toBe("23503");
    });

    it("rejects a found row with no attempt row", async () => {
      expect(
        await pgErrorCode(async (tx) => {
          await tx.insert(sceneDifferenceAttemptFound).values({ attemptId: crypto.randomUUID(), differenceIndex: 0 });
        }),
      ).toBe("23502");
    });

    it("rejects a scene-difference attempt for a puzzle of another type", async () => {
      expect(
        await pgErrorCode(async (tx) => {
          const other = await insertPuzzle(tx, "other", "t236-wrong");
          const [attempt] = await tx.insert(attempts).values({ userId, puzzleId: other }).returning({ id: attempts.id });
          await tx.insert(sceneDifferenceAttempts).values({ attemptId: attempt.id });
        }),
      ).toBe("23503");
    });

    it("deletes the found rows with their attempt", async () => {
      const remaining = await rolledBack(async (tx) => {
        const attemptId = await startAttempt(tx);
        await tx.insert(sceneDifferenceAttemptFound).values({ attemptId, differenceIndex: 1 });
        await tx.delete(attempts).where(eq(attempts.id, attemptId));
        return tx.select().from(sceneDifferenceAttemptFound).where(eq(sceneDifferenceAttemptFound.attemptId, attemptId));
      });
      expect(remaining).toHaveLength(0);
    });
  });
});
