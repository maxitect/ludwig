import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { isPublished } from "@/lib/data/puzzles";
import { userSettings } from "@/db/schema";
import type { UnsubscribeKind } from "@/lib/email/unsubscribe";
import { addDays, londonDate } from "@/utils/london-time";

export const STREAK_MILESTONES = [7, 30, 100, 365];

export type Recipient = { userId: string; email: string; name: string };
export type DigestRow = Recipient & { milestoneDays: number | null };
export type NudgeRow = Recipient & { streak: number };

const milestoneList = sql.join(
  STREAK_MILESTONES.map((days) => sql`${days}`),
  sql`, `,
);

/** Opted-in, verified users not yet sent a digest today (London), with the streak milestone they reached yesterday. */
export async function selectDailyDigests(now: Date): Promise<DigestRow[]> {
  const today = londonDate(now);
  const yesterday = addDays(today, -1);
  const users = await db.execute<{
    user_id: string;
    email: string;
    name: string;
    milestone_days: number | null;
  }>(sql`
    select u.id as user_id, u.email, u.name, m.days as milestone_days
    from user_settings s
    join "user" u on u.id = s.user_id
    left join lateral (
      select k.current_streak - case when exists (
        select 1 from user_daily_solves d where d.user_id = s.user_id and d.day = ${today}::date
      ) then 1 else 0 end as days
      from user_streaks k
      where k.user_id = s.user_id
        and exists (select 1 from user_daily_solves d where d.user_id = s.user_id and d.day = ${yesterday}::date)
    ) m on m.days in (${milestoneList})
    where s.notify_digest
      and u.email_verified
      and (s.digest_sent_at is null or (s.digest_sent_at at time zone 'Europe/London')::date < ${today}::date)
  `);
  return users.rows.map((row) => ({
    userId: row.user_id,
    email: row.email,
    name: row.name,
    milestoneDays: row.milestone_days,
  }));
}

/** Every published daily of a London date: one per daily type, the gear diagram included. */
export async function getDailies(date: string) {
  const rows = await db.query.puzzles.findMany({
    where: {
      RAW: isPublished,
      OR: [{ daily: { date } }, { gearDaily: { date } }],
    },
    columns: { id: true, typeKey: true, slug: true, title: true },
    orderBy: { typeKey: "asc" },
    with: { type: { columns: { name: true } } },
  });
  return rows.map(({ type, ...puzzle }) => ({ ...puzzle, typeName: type.name }));
}

/** Which of these puzzles each of these users has completed. */
export async function getCompletedBy(userIds: string[], puzzleIds: string[]) {
  const rows = await db.query.attempts.findMany({
    where: {
      userId: { in: userIds },
      puzzleId: { in: puzzleIds },
      completedAt: { isNotNull: true },
    },
    columns: { userId: true, puzzleId: true },
  });
  const completed = new Map(userIds.map((id) => [id, new Set<string>()]));
  for (const row of rows) completed.get(row.userId)?.add(row.puzzleId);
  return completed;
}

export async function markDigestSent(userId: string, now: Date) {
  await db
    .update(userSettings)
    .set({ digestSentAt: now })
    .where(eq(userSettings.userId, userId));
}

/** Opted-in, verified users with a current streak of 2 or more, no solve today (London) and no nudge today. */
export async function selectStreakNudges(now: Date): Promise<NudgeRow[]> {
  const today = londonDate(now);
  const result = await db.execute<{
    user_id: string;
    email: string;
    name: string;
    current_streak: number;
  }>(sql`
    select u.id as user_id, u.email, u.name, k.current_streak
    from user_settings s
    join "user" u on u.id = s.user_id
    join user_streaks k on k.user_id = s.user_id
    where s.notify_streak
      and u.email_verified
      and k.current_streak >= 2
      and not exists (select 1 from user_daily_solves d where d.user_id = s.user_id and d.day = ${today}::date)
      and (s.nudge_sent_at is null or (s.nudge_sent_at at time zone 'Europe/London')::date < ${today}::date)
  `);
  return result.rows.map((row) => ({
    userId: row.user_id,
    email: row.email,
    name: row.name,
    streak: row.current_streak,
  }));
}

export async function markStreakNudgeSent(userId: string, now: Date) {
  await db
    .update(userSettings)
    .set({ nudgeSentAt: now })
    .where(eq(userSettings.userId, userId));
}

const notificationColumns = {
  digest: "notifyDigest",
  streak: "notifyStreak",
} as const;

export async function clearNotification(
  userId: string,
  kind: Exclude<UnsubscribeKind, "trail" | "daily">,
) {
  await db
    .update(userSettings)
    .set({ [notificationColumns[kind]]: false })
    .where(eq(userSettings.userId, userId));
}
