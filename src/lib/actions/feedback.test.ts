import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACT_EMAIL } from "@/config/about";
import { FEEDBACK_REASONS } from "@/config/feedback";
import { db } from "@/db";
import {
  attempts,
  feedback,
  feedbackPuzzles,
  feedbackPuzzleTypes,
  puzzleRatings,
  puzzles,
  rateLimit,
  troixPuzzles,
} from "@/db/schema";
import { createTestUser, deleteTestUsers } from "@/db/integrity/harness";
import { registry } from "@/puzzles/registry";
import { seed } from "../../../scripts/seed";

const request = vi.hoisted(() => ({ ip: "198.51.100.1" }));
const session = vi.hoisted(() => ({ userId: null as string | null }));
const sendEmail = vi.hoisted(() => vi.fn());

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": request.ip }),
  cookies: async () => ({ toString: () => "" }),
}));
vi.mock("next/cache", () => ({
  refresh: () => {},
  cacheLife: () => {},
  cacheTag: () => {},
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
  after: (task: () => Promise<unknown>) => void task(),
}));
vi.mock("@/lib/email/send", () => ({ sendEmail }));
vi.mock("@/lib/auth", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/auth")>();
  const api = Object.create(original.auth.api, {
    getSession: {
      value: async () =>
        session.userId ? { user: { id: session.userId } } : null,
    },
  });
  return { ...original, auth: { ...original.auth, api } };
});

const { submitFeedback, setPuzzleRating, resolveFeedback } = await import("./feedback");
const contentDir = mkdtempSync(path.join(tmpdir(), "ludwig-empty-content-"));
let puzzle: { id: string };

beforeAll(async () => {
  await seed({ db, registry, contentDir });
  await db.delete(puzzles).where(eq(puzzles.slug, "t270-action"));
  puzzle = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(puzzles)
      .values({
        typeKey: "troix",
        slug: "t270-action",
        title: "T270 action",
        difficulty: 1,
        publishedAt: new Date(Date.now() - 1000),
      })
      .returning({ id: puzzles.id });
    await tx.insert(troixPuzzles).values({ puzzleId: row.id, size: 6 });
    return row;
  });
});

beforeEach(async () => {
  sendEmail.mockReset();
  session.userId = null;
  await db.delete(feedback);
  await db.delete(rateLimit).where(like(rateLimit.key, "%feedback:%"));
});

afterAll(async () => {
  await db.delete(feedback);
  await db.delete(puzzles).where(eq(puzzles.slug, "t270-action"));
  await deleteTestUsers();
  rmSync(contentDir, { recursive: true, force: true });
});

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};
const send = (fields: Record<string, string>) =>
  submitFeedback({ status: "idle" }, form({ body: "made-up note", ...fields }));
const rows = () => db.select().from(feedback);

describe("submitFeedback", () => {
  it("stores site, type and puzzle feedback with the right link, signed out", async () => {
    expect(await send({ reason: "idea", replyEmail: "reader@test.local" })).toEqual({ status: "sent" });
    expect(await send({ reason: "bug", type: "troix" })).toEqual({ status: "sent" });
    expect(await send({ reason: "puzzle-wording", puzzleId: puzzle.id })).toEqual({ status: "sent" });
    expect((await rows()).map((row) => row.replyEmail).sort()).toEqual([null, null, "reader@test.local"].sort());
    expect(await db.$count(feedbackPuzzles)).toBe(1);
    expect(await db.$count(feedbackPuzzleTypes)).toBe(1);
  });

  it("keeps the account and ignores a reply address from a signed-in sender", async () => {
    session.userId = await createTestUser("feedback-action");
    expect(await send({ reason: "idea", replyEmail: "reader@test.local" })).toEqual({ status: "sent" });
    expect(await rows()).toEqual([expect.objectContaining({ userId: session.userId, replyEmail: null })]);
  });

  it("refuses an empty or over-long note, a bad address and a reason that does not fit", async () => {
    expect((await send({ reason: "idea", body: "  " })).errors?.body).toBeTruthy();
    expect((await send({ reason: "idea", body: "x".repeat(2001) })).errors?.body).toBeTruthy();
    expect((await send({ reason: "idea", replyEmail: "nope" })).errors?.replyEmail).toBeTruthy();
    expect((await send({ reason: "idea", puzzleId: puzzle.id })).errors?.reason).toBeTruthy();
    expect((await send({ reason: "puzzle-other" })).errors?.reason).toBeTruthy();
    expect((await send({})).errors?.reason).toBeTruthy();
    expect((await send({ reason: "puzzle-other", puzzleId: crypto.randomUUID() })).status).toBe("error");
    expect(await rows()).toEqual([]);
  });

  it("refuses the sixth submission in an hour, per address and per account", async () => {
    for (let i = 0; i < 5; i++) expect((await send({ reason: "idea" })).status).toBe("sent");
    expect((await send({ reason: "idea" })).status).toBe("limited");
    expect(await rows()).toHaveLength(5);
    session.userId = await createTestUser("feedback-limit");
    for (let i = 0; i < 5; i++) expect((await send({ reason: "idea" })).status).toBe("sent");
    request.ip = "198.51.100.2";
    expect((await send({ reason: "idea" })).status).toBe("limited");
  });

  it("emails the owner once for a wrong-answer report", async () => {
    await send({ reason: "puzzle-answer", puzzleId: puzzle.id, body: "made-up: two answers" });
    await vi.waitFor(() => expect(sendEmail).toHaveBeenCalledTimes(1));
    expect(sendEmail.mock.calls[0][0]).toMatchObject({
      to: CONTACT_EMAIL,
      subject: "Puzzle report: T270 action",
    });
    expect(sendEmail.mock.calls[0][0].react.props).toMatchObject({
      reason: "Wrong answer or more than one answer",
      note: "made-up: two answers",
    });
  });

  it("emails nothing for any other reason", async () => {
    for (const { key, subject } of FEEDBACK_REASONS.filter((r) => r.key !== "puzzle-answer")) {
      await db.delete(rateLimit).where(like(rateLimit.key, "%feedback:%"));
      const result = await send({ reason: key, ...(subject === "puzzle" && { puzzleId: puzzle.id }) });
      expect(result.status).toBe("sent");
    }
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("setPuzzleRating", () => {
  it("rejects a signed-out caller and a player who has not solved, then rates, switches and removes", async () => {
    await expect(setPuzzleRating(puzzle.id, true)).rejects.toThrow("Unauthorised");
    session.userId = await createTestUser("feedback-rating");
    const mine = () => db.select().from(puzzleRatings).where(eq(puzzleRatings.userId, session.userId!));
    await db.insert(attempts).values({ userId: session.userId, puzzleId: puzzle.id });
    expect(await setPuzzleRating(puzzle.id, true)).toEqual({ ok: false, error: "not-solved" });
    expect(await mine()).toEqual([]);
    await db
      .update(attempts)
      .set({ completedAt: new Date(), durationMs: 1 })
      .where(eq(attempts.userId, session.userId));
    for (const liked of [true, false]) {
      expect(await setPuzzleRating(puzzle.id, liked)).toEqual({ ok: true });
      expect(await mine()).toEqual([expect.objectContaining({ liked })]);
    }
    expect(await setPuzzleRating(puzzle.id, null)).toEqual({ ok: true });
    expect(await mine()).toEqual([]);
  });
});

describe("resolveFeedback", () => {
  it("is refused without an admins row", async () => {
    await send({ reason: "idea" });
    const [{ id }] = await rows();
    await expect(resolveFeedback(form({ id }))).rejects.toThrow("Unauthorised");
    session.userId = await createTestUser("feedback-resolve");
    await expect(resolveFeedback(form({ id }))).rejects.toThrow("Forbidden");
    expect((await rows())[0].resolvedAt).toBeNull();
  });
});
