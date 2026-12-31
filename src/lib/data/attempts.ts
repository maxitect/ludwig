import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { attemptHints, attempts, userSolves, userStreaks } from "@/db/schema";
import { getEpilogueFromState, getPublishedTypeKey, isSolvedState } from "@/lib/data/puzzles";
import { attemptsWithSavedState } from "@/lib/data/saved-state";
import { getCurrentUser, requireUser } from "@/lib/data/user";
import type { CarriedFrom, MergeEntry } from "@/lib/forms/local-progress";
import { getPuzzleModule } from "@/puzzles/registry";
import { sameState } from "@/utils/same-state";

type HintKind = typeof attemptHints.$inferInsert.kind;

export async function getOrCreateAttempt(userId: string, puzzleId: string) {
  const columns = {
    id: attempts.id,
    completedAt: attempts.completedAt,
    durationMs: attempts.durationMs,
  };
  const [created] = await db
    .insert(attempts)
    .values({ userId, puzzleId })
    .onConflictDoNothing({ target: [attempts.userId, attempts.puzzleId] })
    .returning(columns);
  if (created) return created;
  const [existing] = await db
    .select(columns)
    .from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.puzzleId, puzzleId)));
  return existing;
}

/** Returns when it was saved. Given `base`, writes nothing and returns null unless that is still the attempt's last save. */
export async function replaceAttemptState(attemptId: string, state: unknown, base?: number) {
  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .select({ typeKey: attempts.typeKey, lastSavedAt: attempts.lastSavedAt })
      .from(attempts)
      .where(eq(attempts.id, attemptId))
      .for("update");
    if (base !== undefined && attempt.lastSavedAt.getTime() !== base) return null;
    await getPuzzleModule(attempt.typeKey).replaceAttemptState(
      tx,
      attemptId,
      state,
    );
    const [saved] = await tx
      .update(attempts)
      .set({ lastSavedAt: sql`clock_timestamp()` })
      .where(eq(attempts.id, attemptId))
      .returning({ at: attempts.lastSavedAt });
    return saved.at.getTime();
  });
}

/**
 * Writes work a signed-in player did offline, and returns when it was saved and the save it replaced; null when the account has moved on
 * since the state it was carried on from (saved or reset elsewhere), which is then kept.
 */
export async function replaceCarriedState(
  attemptId: string,
  typeKey: string,
  state: unknown,
  { base, sent = [] }: CarriedFrom,
) {
  const puzzleModule = getPuzzleModule(typeKey);
  const [{ lastSavedAt }] = await db
    .select({ lastSavedAt: attempts.lastSavedAt })
    .from(attempts)
    .where(eq(attempts.id, attemptId));
  const held = await puzzleModule.loadAttemptState(attemptId);
  // A save whose answer was lost may be the one that moved the account on.
  const ours = held === null
    ? base === null
    : lastSavedAt.getTime() === base || sent.some((value) => {
        const parsed = puzzleModule.schema.attemptSchema.safeParse(value);
        return parsed.success && sameState(parsed.data, held);
      });
  const savedAt = ours ? await replaceAttemptState(attemptId, state, lastSavedAt.getTime()) : null;
  return savedAt === null ? null : { savedAt, base: held === null ? null : lastSavedAt.getTime() };
}

async function findAttempt(userId: string, puzzleId: string) {
  return db.query.attempts.findFirst({
    where: { userId, puzzleId },
    columns: { id: true, typeKey: true },
  });
}

/** The user's recorded completion for a puzzle, or null while it is unsolved. */
export async function getCompletion(userId: string, puzzleId: string) {
  const completed = await db.query.attempts.findFirst({
    where: { userId, puzzleId, completedAt: { isNotNull: true } },
    columns: { durationMs: true },
  });
  return completed ?? null;
}

/** Whether the user has solved any puzzle of the type. */
export async function hasCompletedType(userId: string, typeKey: string) {
  const completed = await db.query.attempts.findFirst({
    where: { userId, typeKey, completedAt: { isNotNull: true } },
    columns: { id: true },
  });
  return completed !== undefined;
}

/** The hints the user took on a solved puzzle and their current daily streak, for the share text. */
export async function getShareStats(puzzleId: string) {
  const { id: userId } = await requireUser();
  const [solves, streaks] = await Promise.all([
    db
      .select({ hints: userSolves.hints })
      .from(userSolves)
      .where(and(eq(userSolves.userId, userId), eq(userSolves.puzzleId, puzzleId))),
    db
      .select({ current: userStreaks.currentStreak })
      .from(userStreaks)
      .where(eq(userStreaks.userId, userId)),
  ]);
  const solve = solves[0];
  if (!solve) return null;
  return { hints: solve.hints, streak: streaks[0]?.current ?? 0 };
}

/** The user's saved state for a puzzle, parsed by the type's `attemptSchema`, or null when there is none. */
export async function getAttemptState(userId: string, puzzleId: string) {
  const attempt = await findAttempt(userId, puzzleId);
  if (!attempt) return null;
  return getPuzzleModule(attempt.typeKey).loadAttemptState(attempt.id);
}

/** When the user's state for a puzzle was last saved, or null with no attempt. */
export async function getLastSavedAt(userId: string, puzzleId: string) {
  const attempt = await db.query.attempts.findFirst({
    where: { userId, puzzleId },
    columns: { lastSavedAt: true },
  });
  return attempt?.lastSavedAt.getTime() ?? null;
}

/** The epilogue of a puzzle the user has solved, from the state saved with the solve; null while it is unsolved. */
export async function getSolvedEpilogue(userId: string, puzzleId: string) {
  const solved = await db.query.attempts.findFirst({
    where: { userId, puzzleId, completedAt: { isNotNull: true } },
    columns: { id: true, typeKey: true },
  });
  if (!solved) return null;
  const state = await getPuzzleModule(solved.typeKey).loadAttemptState(
    solved.id,
  );
  return getEpilogueFromState(solved.typeKey, puzzleId, state);
}

export async function clearAttemptState(userId: string, puzzleId: string) {
  const attempt = await findAttempt(userId, puzzleId);
  if (!attempt) return;
  await getPuzzleModule(attempt.typeKey).clearAttemptState(attempt.id);
}

export async function recordHint(
  attemptId: string,
  kind: HintKind,
  row?: number,
  col?: number,
) {
  await db.insert(attemptHints).values({ attemptId, kind, row, col });
}

/** Sets completion once; the duration is clamped to `[0, now - started_at]`. */
export async function completeAttempt(attemptId: string, durationMs: number) {
  await db
    .update(attempts)
    .set({
      completedAt: sql`now()`,
      durationMs: sql`greatest(0, least(${durationMs}::bigint, floor(extract(epoch from (now() - ${attempts.startedAt})) * 1000)::bigint))::integer`,
    })
    .where(
      and(eq(attempts.id, attemptId), sql`${attempts.completedAt} is null`),
    );
}

/** The subset of `puzzleIds` the signed-in user has completed; empty when signed out. */
export async function getSolvedPuzzleIds(puzzleIds: string[]) {
  if (puzzleIds.length === 0) return new Set<string>();
  const user = await getCurrentUser();
  if (!user) return new Set<string>();
  const rows = await db.query.attempts.findMany({
    where: {
      userId: user.id,
      puzzleId: { in: puzzleIds },
      completedAt: { isNotNull: true },
    },
    columns: { puzzleId: true },
  });
  return new Set(rows.map(({ puzzleId }) => puzzleId));
}

/** The subset of `puzzleIds` the signed-in user has saved work on and not completed; empty when signed out. */
export async function getStartedPuzzleIds(puzzleIds: string[]) {
  if (puzzleIds.length === 0) return new Set<string>();
  const user = await getCurrentUser();
  if (!user) return new Set<string>();
  const rows = await db.query.attempts.findMany({
    where: {
      userId: user.id,
      puzzleId: { in: puzzleIds },
      completedAt: { isNull: true },
      RAW: (attempt) => sql`${attempt.id} in (${attemptsWithSavedState})`,
    },
    columns: { puzzleId: true },
  });
  return new Set(rows.map(({ puzzleId }) => puzzleId));
}

/**
 * Merges signed-out progress into the user's attempts. The server wins on conflict:
 * local state is written only when the server has none, when it was carried on from the server's own state
 * (`replaceCarriedState`), or when it is the correct grid of a solve the server holds no correct grid for. Local completion is carried
 * over only when the server attempt is not complete, with the duration clamped to the local
 * start-to-completion window. Entries that don't validate are skipped. Returns the puzzles whose
 * local state was written, with when it was saved and the save it replaced.
 */
export async function mergeLocalProgress(entries: MergeEntry[]) {
  const { id: userId } = await requireUser();
  const taken: { puzzleId: string; savedAt: number; base: number | null }[] = [];
  for (const entry of entries) {
    const typeKey = await getPublishedTypeKey(entry.puzzleId);
    if (typeKey === null || typeKey !== entry.typeKey) continue;
    const puzzleModule = getPuzzleModule(typeKey);
    const state = puzzleModule.schema.attemptSchema.safeParse(entry.state);
    if (!state.success) continue;

    const attempt = await getOrCreateAttempt(userId, entry.puzzleId);
    const held = await puzzleModule.loadAttemptState(attempt.id);
    const correctGridMissing = async () =>
      entry.completedAt !== undefined &&
      !(await isSolvedState(entry.typeKey, entry.puzzleId, held)) &&
      (await isSolvedState(entry.typeKey, entry.puzzleId, state.data));
    if (attempt.completedAt === null && (entry.base !== undefined || entry.sent)) {
      const saved = await replaceCarriedState(attempt.id, entry.typeKey, state.data, {
        base: entry.base ?? null,
        sent: entry.sent,
      });
      if (saved) taken.push({ puzzleId: entry.puzzleId, ...saved });
    } else if (held === null || (await correctGridMissing())) {
      const savedAt = await replaceAttemptState(attempt.id, state.data);
      if (savedAt !== null && held === null) taken.push({ puzzleId: entry.puzzleId, savedAt, base: null });
    }
    if (entry.completedAt !== undefined && attempt.completedAt === null) {
      const completedAt = Math.min(entry.completedAt, Date.now());
      const startedAt = Math.min(entry.startedAt, completedAt);
      await db
        .update(attempts)
        .set({
          startedAt: sql`least(${attempts.startedAt}, ${new Date(startedAt)})`,
          completedAt: new Date(completedAt),
          durationMs:
            entry.durationMs === undefined
              ? null
              : Math.min(entry.durationMs, completedAt - startedAt),
        })
        .where(
          and(eq(attempts.id, attempt.id), sql`${attempts.completedAt} is null`),
        );
    }
  }
  return taken;
}
