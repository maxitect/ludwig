import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import {
  ACCOUNT_ATTEMPTS_LIMIT,
  ACCOUNTS_PAGE_SIZE,
  type AccountSort,
  type AdminRange,
} from "@/config/admin";
import { db } from "@/db";
import {
  bucketOf,
  fillBuckets,
  isoOf,
  isoOfUtc,
  resolveWindow,
  windowStart,
  type Client,
} from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";

const SORT_COLUMN: Record<AccountSort, string> = {
  created: "u.created_at",
  name: "lower(u.name)",
  email: "u.email",
  session: "sess.last_session",
  started: "coalesce(stats.started, 0)",
  solved: "coalesce(stats.solved, 0)",
};

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export type AccountListQuery = {
  q: string;
  sort: AccountSort;
  descending: boolean;
  page: number;
};

/** One page of accounts, matched by name or email, with the totals the list needs. Account ids are never taken from here to act on. */
export async function getAdminAccountList(
  { q, sort, descending, page }: AccountListQuery,
  client: Client = db,
) {
  await requireAdmin();
  const pattern = `%${escapeLike(q.trim())}%`;
  const order = sql.raw(`${SORT_COLUMN[sort]} ${descending ? "desc" : "asc"} nulls last`);
  const { rows } = await client.execute<{
    id: string;
    name: string;
    email: string;
    createdAt: string;
    emailVerified: boolean;
    lastSession: string | null;
    started: number;
    solved: number;
    total: number;
  }>(sql`
    with stats as (
      select user_id, count(*)::integer as started, count(completed_at)::integer as solved
        from attempts group by user_id
    ), sess as (
      select user_id, max(updated_at) as last_session from session group by user_id
    )
    select u.id, u.name, u.email, ${isoOfUtc("u.created_at")} as "createdAt", u.email_verified as "emailVerified",
           ${isoOfUtc("sess.last_session")} as "lastSession",
           coalesce(stats.started, 0) as "started", coalesce(stats.solved, 0) as "solved",
           count(*) over ()::integer as "total"
      from "user" u
      left join stats on stats.user_id = u.id
      left join sess on sess.user_id = u.id
     where ${q.trim() === ""} or u.name ilike ${pattern} or u.email ilike ${pattern}
     order by ${order}, u.id
     limit ${ACCOUNTS_PAGE_SIZE} offset ${(page - 1) * ACCOUNTS_PAGE_SIZE}
  `);
  if (rows.length === 0) return { accounts: [], total: 0 };
  const ids = sql.join(rows.map(({ id }) => sql`${id}::uuid`), sql`, `);
  const { rows: extras } = await client.execute<{
    userId: string;
    lastPuzzle: string | null;
    lastPuzzleType: string | null;
    favourites: string | null;
    streak: number;
    notifyFavourites: boolean;
    notifyStreak: boolean;
  }>(sql`
    select u.id as "userId",
           last.title as "lastPuzzle", last.type_name as "lastPuzzleType",
           (select string_agg(t.name, ', ' order by t.sort)
              from user_favourite_types f join puzzle_types t on t.key = f.type_key
             where f.user_id = u.id) as "favourites",
           coalesce(s.current_streak, 0) as "streak",
           coalesce(us.notify_favourites, false) as "notifyFavourites",
           coalesce(us.notify_streak, false) as "notifyStreak"
      from "user" u
      left join lateral (
        select p.title, t.name as type_name
          from attempts a join puzzles p on p.id = a.puzzle_id join puzzle_types t on t.key = a.type_key
         where a.user_id = u.id order by a.last_saved_at desc limit 1
      ) last on true
      left join user_streaks s on s.user_id = u.id
      left join user_settings us on us.user_id = u.id
     where u.id in (${ids})
  `);
  const byUser = new Map(extras.map((row) => [row.userId, row]));
  return {
    total: rows[0].total,
    accounts: rows.map(({ total: _total, ...row }) => ({
      ...row,
      ...byUser.get(row.id)!,
    })),
  };
}

const idSchema = z.uuid();

/** One account's details, or null for an unknown id. */
export async function getAdminAccount(id: string, client: Client = db) {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return null;
  const { rows } = await client.execute<{
    id: string;
    name: string;
    email: string;
    createdAt: string;
    emailVerified: boolean;
    lastSession: string | null;
    started: number;
    solved: number;
    streak: number;
    longestStreak: number;
    favourites: string | null;
    notifyFavourites: boolean;
    notifyStreak: boolean;
    onTrailList: boolean;
  }>(sql`
    select u.id, u.name, u.email, ${isoOfUtc("u.created_at")} as "createdAt", u.email_verified as "emailVerified",
           (select ${isoOfUtc("max(updated_at)")} from session where user_id = u.id) as "lastSession",
           (select count(*)::integer from attempts where user_id = u.id) as "started",
           (select count(completed_at)::integer from attempts where user_id = u.id) as "solved",
           coalesce(s.current_streak, 0) as "streak", coalesce(s.longest_streak, 0) as "longestStreak",
           (select string_agg(t.name, ', ' order by t.sort)
              from user_favourite_types f join puzzle_types t on t.key = f.type_key
             where f.user_id = u.id) as "favourites",
           coalesce(us.notify_favourites, false) as "notifyFavourites",
           coalesce(us.notify_streak, false) as "notifyStreak",
           exists (select 1 from trail_reminders r where r.email = lower(u.email)) as "onTrailList"
      from "user" u
      left join user_streaks s on s.user_id = u.id
      left join user_settings us on us.user_id = u.id
     where u.id = ${id}
  `);
  return rows[0] ?? null;
}

/** An account's attempts, newest first, with the checks and reveals it used. */
export async function getAdminAccountAttempts(id: string, client: Client = db) {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return [];
  const { rows } = await client.execute<{
    typeKey: string;
    typeName: string;
    slug: string;
    title: string;
    startedAt: string;
    completedAt: string | null;
    durationMs: number | null;
    checks: number;
    hints: number;
    reveals: number;
  }>(sql`
    select a.type_key as "typeKey", t.name as "typeName", p.slug, p.title,
           ${isoOf("a.started_at")} as "startedAt", ${isoOf("a.completed_at")} as "completedAt", a.duration_ms as "durationMs",
           count(h.id) filter (where h.kind in ('check_cell', 'check_all'))::integer as "checks",
           count(h.id)::integer as "hints",
           count(h.id) filter (where h.kind in ('reveal_cell', 'reveal_all'))::integer as "reveals"
      from attempts a
      join puzzles p on p.id = a.puzzle_id
      join puzzle_types t on t.key = a.type_key
      left join attempt_hints h on h.attempt_id = a.id
     where a.user_id = ${id}
     group by a.id, t.name, p.slug, p.title
     order by a.started_at desc
     limit ${ACCOUNT_ATTEMPTS_LIMIT}
  `);
  return rows;
}

/** Solves per type, and solves per bucket over the range. */
export async function getAdminAccountSolves(
  id: string,
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = await resolveWindow(range, now, client);
  if (!idSchema.safeParse(id).success) return { bucket: window.bucket, types: [], points: fillBuckets(window, [], (day) => ({ day, solves: 0 })) };
  const [types, series] = await Promise.all([
    client.execute<{ name: string; started: number; solved: number }>(sql`
      select t.name, count(*)::integer as "started", count(a.completed_at)::integer as "solved"
        from attempts a join puzzle_types t on t.key = a.type_key
       where a.user_id = ${id}
       group by t.name, t.sort
       order by 3 desc, 2 desc, t.sort
    `),
    client.execute<{ day: string; solves: number }>(sql`
      select ${bucketOf(sql`(completed_at at time zone 'Europe/London')::date`, window.bucket)}::text as "day",
             count(*)::integer as "solves"
        from attempts
       where user_id = ${id} and completed_at >= ${windowStart(window.start)}
       group by 1
    `),
  ]);
  return {
    bucket: window.bucket,
    types: types.rows,
    points: fillBuckets(window, series.rows, (day) => ({ day, solves: 0 })),
  };
}
