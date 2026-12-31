import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content as file, meta } from "./fixtures/content/reverse-chess/dev-two-knights";
import { db } from "@/db";
import { pgErrorCode, forceDeferred, type Tx } from "@/db/integrity/harness";
import { puzzles } from "@/db/schema";
import { check } from "./check";
import { load } from "./load";
import { loadSolution } from "./load-solution";
import { reverseChessModule } from "./module";
import { contentSchema, payloadSchema } from "./schema";
import { reverseChessProofSteps } from "./tables";

const SLUG = "t333-proof-steps";
const content = contentSchema.parse(file);
let puzzleId: string;

beforeAll(async () => {
  await db.execute(
    sql`insert into puzzle_categories (key, name, sort) values ('rc-test', 'rc', 99) on conflict (key) do nothing`,
  );
  await db.execute(sql`
    insert into puzzle_types (key, category_key, name, description, subtype_table, sort)
    values ('reverse-chess', 'rc-test', 'rc', 'rc', 'reverse_chess_puzzles', 1)
    on conflict (key) do nothing
  `);
  await db.delete(puzzles).where(eq(puzzles.slug, SLUG));
  puzzleId = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({ typeKey: "reverse-chess", slug: SLUG, title: meta.title, difficulty: meta.difficulty })
      .returning({ id: puzzles.id });
    await reverseChessModule.upsertContent(tx, row.id, content);
    return row.id;
  });
});

afterAll(async () => {
  await db.delete(puzzles).where(eq(puzzles.slug, SLUG));
  await db.execute(
    sql`delete from puzzle_types where key = 'reverse-chess' and category_key = 'rc-test'`,
  );
  await db.execute(sql`delete from puzzle_categories where key = 'rc-test'`);
});

const stored = () =>
  db
    .select({ position: reverseChessProofSteps.position, body: reverseChessProofSteps.body })
    .from(reverseChessProofSteps)
    .where(eq(reverseChessProofSteps.puzzleId, puzzleId))
    .orderBy(reverseChessProofSteps.position);

/** The error code of adding one row beside the stored steps, with the deferred trigger fired and the row rolled back. */
const adding = (position: number, body: string) =>
  pgErrorCode(async (tx: Tx) => {
    await tx.insert(reverseChessProofSteps).values({ puzzleId, position, body });
    await forceDeferred(tx);
  });

describe("reverse_chess_proof_steps", () => {
  const next = content.proofSteps!.length + 1;

  it("holds the content's steps in order, from position 1", async () => {
    expect(await stored()).toEqual(
      content.proofSteps!.map((body, index) => ({ position: index + 1, body })),
    );
  });

  it("accepts the next position, at 400 characters", async () => {
    expect(await adding(next, "x".repeat(400))).toBeUndefined();
  });

  it("refuses a gap, at commit", async () => {
    expect(await adding(next + 1, "a gap")).toBe("23000");
  });

  it("refuses removing a step from the middle", async () => {
    expect(
      await pgErrorCode(async (tx) => {
        await tx.execute(
          sql`delete from reverse_chess_proof_steps where puzzle_id = ${puzzleId} and position = 2`,
        );
        await forceDeferred(tx);
      }),
    ).toBe("23000");
  });

  it.each([
    ["a zero position", 0, "zero"],
    ["an empty body", next, ""],
    ["a body over 400 characters", next, "x".repeat(401)],
  ])("refuses %s", async (_, position, body) => {
    expect(await adding(position, body)).toBe("23514");
  });

  it("is written again by a second seed, without moving", async () => {
    await db.transaction((tx) => reverseChessModule.upsertContent(tx, puzzleId, content));
    expect(await stored()).toHaveLength(content.proofSteps!.length);
  });

  it("reads back what the content says, so an unchanged file is skipped", async () => {
    const read = (await reverseChessModule.readContent(db)).get(SLUG);
    expect(read).toMatchObject({ proofSteps: content.proofSteps });
  });
});

describe("the proof before a correct answer", () => {
  it("is not in the payload, which says only that the whole history is needed", async () => {
    const payload = await load(puzzleId);
    expect(payload.wholeHistory).toBe(true);
    expect(payloadSchema.strict().safeParse(payload).success).toBe(true);
    expect(
      payloadSchema.strict().safeParse({ ...payload, proofSteps: content.proofSteps }).success,
    ).toBe(false);
    for (const step of content.proofSteps!) {
      expect(JSON.stringify(payload)).not.toContain(step);
    }
  });

  it("comes back with a correct answer, and nothing but a no with a wrong one", async () => {
    const [payload, solution] = await Promise.all([load(puzzleId), loadSolution(puzzleId)]);
    const [ply] = content.solutionPlies;
    const right = check(payload, solution, { plies: [ply] });
    expect(right).toEqual({ correct: true, epilogue: content.proofSteps });
    // Legal to take back, but it leaves the board in a position no game reaches.
    const wrong = check(payload, solution, { plies: [{ ...ply, uncapture: "rook" }] });
    expect(wrong).toEqual({ correct: false });
  });
});
