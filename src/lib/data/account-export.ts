import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userStreaks } from "@/db/schema";
import { reasonLabel } from "@/config/feedback";
import { getDeskDrawers } from "@/lib/data/desk-drawers";
import { requireUser } from "@/lib/data/user";
import { getPuzzleModule } from "@/puzzles/registry";

/** Everything the signed-in player entered or earned, and nothing from the puzzles' answer columns. */
export async function exportAccountData() {
  const { id, email } = await requireUser();
  const drawers = await getDeskDrawers(id);
  return buildAccountExport(
    { id, email },
    drawers.filter((drawer) => !drawer.locked && drawer.keyed).map(({ place }) => place),
  );
}

/** What is kept for an address rather than an account: the morning email and the trail reminder. */
export async function readAddressRows(email: string) {
  const where = { email: email.toLowerCase() };
  const [morning, reminder] = await Promise.all([
    db.query.dailySubscribers.findFirst({ where, columns: { createdAt: true, confirmedAt: true, sentAt: true } }),
    db.query.trailReminders.findFirst({ where, columns: { createdAt: true, confirmedAt: true, remindedAt: true } }),
  ]);
  return {
    morningEmailWithoutAccount: morning
      ? { askedAt: morning.createdAt, confirmedAt: morning.confirmedAt, lastSentAt: morning.sentAt }
      : null,
    trailReminder: reminder
      ? { askedAt: reminder.createdAt, confirmedAt: reminder.confirmedAt, remindedAt: reminder.remindedAt }
      : null,
  };
}

/** The export for one account, by id. Callers have already proved whose account it is: the signed-in player, or the owner's runbook. */
export async function buildAccountExport(
  { id, email }: { id: string; email: string },
  deskUnlocked: string[] | null = null,
) {
  const [profile, settings, favourites, visits, rows, streaks, address, sent, ratings] =
    await Promise.all([
      db.query.user.findFirst({
        where: { id },
        columns: { name: true, email: true, createdAt: true, emailVerified: true },
      }),
      db.query.userSettings.findFirst({
        where: { userId: id },
        columns: {
          theme: true,
          chessNotation: true,
          reduceMotion: true,
          flatDesk: true,
          notifyDigest: true,
          notifyStreak: true,
          digestSentAt: true,
          nudgeSentAt: true,
        },
      }),
      db.query.userFavouriteTypes.findMany({
        where: { userId: id },
        columns: { typeKey: true, createdAt: true },
      }),
      db.query.userTypeVisits.findMany({
        where: { userId: id },
        columns: { typeKey: true, visitedAt: true },
      }),
      db.query.attempts.findMany({
        where: { userId: id },
        orderBy: { startedAt: "asc" },
        columns: {
          id: true,
          typeKey: true,
          startedAt: true,
          completedAt: true,
          durationMs: true,
          lastSavedAt: true,
        },
        with: {
          puzzle: { columns: { slug: true, title: true } },
          hints: { columns: { kind: true, row: true, col: true, usedAt: true } },
        },
      }),
      db.select().from(userStreaks).where(eq(userStreaks.userId, id)),
      readAddressRows(email),
      db.query.feedback.findMany({
        where: { userId: id },
        orderBy: { createdAt: "asc" },
        columns: { reason: true, body: true, createdAt: true, resolvedAt: true },
        with: {
          puzzleLink: {
            columns: {},
            with: { puzzle: { columns: { slug: true, title: true } } },
          },
          typeLink: { columns: { type: true } },
        },
      }),
      db.query.puzzleRatings.findMany({
        where: { userId: id },
        orderBy: { ratedAt: "asc" },
        columns: { liked: true, ratedAt: true },
        with: {
          puzzle: { columns: { slug: true, title: true, typeKey: true } },
        },
      }),
    ]);

  const attemptsOut = await Promise.all(
    rows.map(async ({ id: attemptId, puzzle, hints, ...attempt }) => ({
      puzzle: puzzle.slug,
      puzzleTitle: puzzle.title,
      type: attempt.typeKey,
      startedAt: attempt.startedAt,
      solvedAt: attempt.completedAt,
      timeMs: attempt.durationMs,
      lastSavedAt: attempt.lastSavedAt,
      hintsUsed: hints.map(({ kind, row, col, usedAt }) => ({
        kind,
        row,
        col,
        usedAt,
      })),
      savedState: await getPuzzleModule(attempt.typeKey).loadAttemptState(attemptId),
    })),
  );

  return {
    exportedAt: new Date().toISOString(),
    account: profile,
    settings: settings ?? null,
    favouriteTypes: favourites,
    typeVisits: visits,
    attempts: attemptsOut,
    streaks: streaks[0]
      ? {
          current: streaks[0].currentStreak,
          longest: streaks[0].longestStreak,
        }
      : { current: 0, longest: 0 },
    deskUnlocked,
    feedback: sent.map(({ puzzleLink, typeLink, reason, ...row }) => ({
      reason: reasonLabel(reason),
      puzzle: puzzleLink?.puzzle.slug ?? null,
      puzzleTitle: puzzleLink?.puzzle.title ?? null,
      type: typeLink?.type ?? null,
      message: row.body,
      sentAt: row.createdAt,
      resolvedAt: row.resolvedAt,
    })),
    ratings: ratings.map(({ puzzle, liked, ratedAt }) => ({
      puzzle: puzzle.slug,
      puzzleTitle: puzzle.title,
      type: puzzle.typeKey,
      liked,
      ratedAt,
    })),
    emailPreferences: {
      dailyDigest: settings?.notifyDigest ?? false,
      streakNudge: settings?.notifyStreak ?? false,
      ...address,
    },
  };
}
