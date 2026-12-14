import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import {
  attempts,
  feedback,
  feedbackPuzzles,
  feedbackPuzzleTypes,
  puzzleRatings,
  puzzles,
  user,
} from "@/db/schema";
import { upsertFeedbackReasons } from "@/lib/data/feedback";
import {
  createFixtureSubtype,
  createTestUser,
  deleteTestUsers,
  forceDeferred,
  pgError,
  rolledBack,
  type Tx,
} from "./harness";

beforeAll(() => upsertFeedbackReasons());
afterAll(deleteTestUsers);

async function createPuzzle(tx: Tx) {
  await createFixtureSubtype(tx);
  const [{ id }] = await tx
    .insert(puzzles)
    .values({ typeKey: "fx", slug: "zz-feedback", title: "t", difficulty: 1 })
    .returning({ id: puzzles.id });
  await tx.execute(sql`insert into zz_fixture_puzzles (puzzle_id) values (${id})`);
  return id;
}

async function report(
  tx: Tx,
  reason: string,
  links: { puzzleId?: string; type?: string } = {},
  extra: Partial<typeof feedback.$inferInsert> = {},
) {
  const [{ id }] = await tx
    .insert(feedback)
    .values({ reason, body: "made up", ...extra })
    .returning({ id: feedback.id });
  if (links.puzzleId) {
    await tx.insert(feedbackPuzzles).values({ feedbackId: id, puzzleId: links.puzzleId });
  }
  if (links.type) {
    await tx.insert(feedbackPuzzleTypes).values({ feedbackId: id, type: links.type });
  }
  return id;
}

/** The error the deferred triggers raise at commit, or undefined when the rows would commit. */
const atCommit = (fn: (tx: Tx, puzzleId: string) => Promise<unknown>) =>
  pgError(async (tx) => {
    await fn(tx, await createPuzzle(tx));
    await forceDeferred(tx);
  });

describe("feedback subjects", () => {
  it("accepts puzzle, type and site feedback", async () => {
    expect(
      await atCommit(async (tx, puzzleId) => {
        await report(tx, "puzzle-answer", { puzzleId });
        await report(tx, "bug", { type: "fx" });
        await report(tx, "idea");
      }),
    ).toBeUndefined();
  });

  it.each([
    ["both join rows", "puzzle-answer", true, true, "has two subjects"],
    ["both join rows with a general reason", "bug", true, true, "has two subjects"],
    ["a puzzle-only reason on the site", "puzzle-wording", false, false, "does not fit"],
    ["a puzzle-only reason on a type", "puzzle-wording", false, true, "does not fit"],
    ["a general reason on a puzzle", "idea", true, false, "does not fit"],
  ])("rejects %s", async (_, reason, onPuzzle, onType, message) => {
    const error = await atCommit((tx, puzzleId) =>
      report(tx, reason, {
        puzzleId: onPuzzle ? puzzleId : undefined,
        type: onType ? "fx" : undefined,
      }),
    );
    expect(error?.code).toBe("23000");
    expect(error?.message).toContain(message);
  });

  it("rejects a reason changed to one that does not fit", async () => {
    const error = await atCommit(async (tx) => {
      const id = await report(tx, "bug");
      await forceDeferred(tx);
      await tx.update(feedback).set({ reason: "puzzle-other" }).where(eq(feedback.id, id));
    });
    expect(error?.message).toContain("does not fit");
  });

  it("rejects an unknown reason, an empty or over-long body and a reply address on an account's report", async () => {
    const userId = await createTestUser("feedback-checks");
    const code = async (fn: (tx: Tx) => Promise<unknown>) => (await pgError(fn))?.code;
    expect(await code((tx) => report(tx, "nope"))).toBe("23503");
    expect(await code((tx) => report(tx, "bug", {}, { body: "  " }))).toBe("23514");
    expect(await code((tx) => report(tx, "bug", {}, { body: "x".repeat(2001) }))).toBe("23514");
    expect(await code((tx) => report(tx, "bug", {}, { userId, replyEmail: "a@test.local" }))).toBe("23514");
    expect(await code((tx) => report(tx, "bug", {}, { replyEmail: "a@test.local" }))).toBeUndefined();
    expect(await code((tx) => report(tx, "bug", {}, { body: "x".repeat(2000) }))).toBeUndefined();
  });

  it("removes a puzzle's reports with the puzzle, leaving others", async () => {
    const left = await rolledBack(async (tx) => {
      const puzzleId = await createPuzzle(tx);
      const onPuzzle = await report(tx, "puzzle-other", { puzzleId });
      const onSite = await report(tx, "other");
      await forceDeferred(tx);
      await tx.delete(puzzles).where(eq(puzzles.id, puzzleId));
      const rows = await tx.select({ id: feedback.id }).from(feedback);
      return { onPuzzle, onSite, ids: rows.map((row) => row.id) };
    });
    expect(left.ids).not.toContain(left.onPuzzle);
    expect(left.ids).toContain(left.onSite);
  });

  it("removes an account's reports and ratings with the account", async () => {
    const userId = await createTestUser("feedback-cascade");
    const counts = await rolledBack(async (tx) => {
      const puzzleId = await createPuzzle(tx);
      await tx.insert(attempts).values({ userId, puzzleId, completedAt: new Date(), durationMs: 1 });
      await tx.insert(puzzleRatings).values({ userId, puzzleId, liked: true });
      await report(tx, "puzzle-answer", { puzzleId }, { userId });
      await forceDeferred(tx);
      await tx.delete(user).where(eq(user.id, userId));
      return [
        (await tx.select().from(feedback).where(eq(feedback.userId, userId))).length,
        (await tx.select().from(puzzleRatings).where(eq(puzzleRatings.userId, userId))).length,
        (await tx.select().from(feedbackPuzzles).where(eq(feedbackPuzzles.puzzleId, puzzleId))).length,
      ];
    });
    expect(counts).toEqual([0, 0, 0]);
  });
});

describe("puzzle_ratings", () => {
  it("allows one rating, only once the player has solved the puzzle, and goes with the puzzle", async () => {
    const userId = await createTestUser("rating");
    const rate = async (tx: Tx, puzzleId: string) =>
      tx.insert(puzzleRatings).values({ userId, puzzleId, liked: true });

    for (const attempted of [false, true]) {
      const error = await atCommit(async (tx, puzzleId) => {
        if (attempted) await tx.insert(attempts).values({ userId, puzzleId });
        await rate(tx, puzzleId);
      });
      expect(error?.message).toContain("has not solved");
    }

    const solve = async (tx: Tx, puzzleId: string) =>
      tx.insert(attempts).values({ userId, puzzleId, completedAt: new Date(), durationMs: 1 });
    expect(
      (
        await atCommit(async (tx, puzzleId) => {
          await solve(tx, puzzleId);
          await rate(tx, puzzleId);
          await rate(tx, puzzleId);
        })
      )?.code,
    ).toBe("23505");

    const left = await rolledBack(async (tx) => {
      const puzzleId = await createPuzzle(tx);
      await solve(tx, puzzleId);
      await rate(tx, puzzleId);
      await tx.delete(puzzles).where(eq(puzzles.id, puzzleId));
      return tx.select().from(puzzleRatings).where(eq(puzzleRatings.userId, userId));
    });
    expect(left).toEqual([]);
  });
});
