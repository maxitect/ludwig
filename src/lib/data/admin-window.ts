import "server-only";
import { sql } from "drizzle-orm";
import { cache } from "react";
import {
  ADMIN_RANGES,
  type AdminBucket,
  type AdminRange,
} from "@/config/admin";
import { db } from "@/db";
import type { searchDailyTotals, webDailyTotals } from "@/db/schema";
import { bucketStarts } from "@/utils/admin-buckets";
import { addDays, londonDate } from "@/utils/london-time";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Client = typeof db | Transaction;

export type AdminWindow = {
  start: string;
  today: string;
  bucket: AdminBucket;
};

/**
 * The London days a range covers, today included. `all` starts at the earliest day any dashboard table holds, so the
 * chart axis does not stretch back over years with no data.
 */
export async function resolveWindow(
  range: AdminRange,
  now: Date,
  client: Client,
): Promise<AdminWindow> {
  const today = londonDate(now);
  const { days, bucket } = ADMIN_RANGES.find(({ value }) => value === range)!;
  if (days !== null) return { start: addDays(today, 1 - days), today, bucket };
  return { start: (await firstDataDay(client)) ?? today, today, bucket };
}

type DailyTotals = typeof webDailyTotals | typeof searchDailyTotals;

/**
 * The range's window for figures imported once a day: it ends at the last day `table` stores, not at today, and covers
 * as many days as the range says. With nothing stored it ends today.
 */
export async function resolveStoredWindow(
  range: AdminRange,
  now: Date,
  table: DailyTotals,
  client: Client,
) {
  const last = await lastStoredDay(londonDate(now), table, client);
  return resolveWindow(range, last ? new Date(`${last}T12:00:00Z`) : now, client);
}

/** Once per request, so every read on the page covers the same days. */
const lastStoredDay = cache(async (today: string, table: DailyTotals, client: Client) => {
  const { rows } = await client.execute<{ last: string | null }>(
    sql`select max(day)::text as "last" from ${table} where day <= ${today}::date`,
  );
  return rows[0]?.last ?? null;
});

/** Once per request, however many reads on the page ask for `all`. */
const firstDataDay = cache(async (client: Client) => {
  const { rows } = await client.execute<{ first: string | null }>(sql`
    select least(
      (select min(day) from daily_event_counts),
      (select min(day) from web_daily_totals),
      (select min(day) from search_daily_totals),
      (select (min(occurred_at) at time zone 'Europe/London')::date from events),
      (select (min(created_at) at time zone 'UTC' at time zone 'Europe/London')::date from "user")
    )::text as "first"
  `);
  return rows[0]?.first ?? null;
});

export const windowStart = (start: string) =>
  sql`(${start}::date::timestamp at time zone 'Europe/London')`;

/** SQL for the bucket a date column falls in: the day, the Monday of its week or the first of its month. */
export function bucketOf(column: ReturnType<typeof sql>, bucket: AdminBucket) {
  return bucket === "day"
    ? sql`${column}::date`
    : sql`date_trunc(${sql.raw(`'${bucket}'`)}, ${column})::date`;
}

/** One entry per bucket of the window, in order, with `empty` where the rows have none. */
export function fillBuckets<T extends { day: string }>(
  window: AdminWindow,
  rows: T[],
  empty: (day: string) => T,
) {
  const byDay = new Map(rows.map((row) => [row.day, row]));
  return bucketStarts(window.start, window.today, window.bucket).map(
    (day) => byDay.get(day) ?? empty(day),
  );
}

/**
 * One row per day, kind, type, country, signed-in, consent and display-mode group. A day comes from `daily_event_counts` when it
 * has rows there and from `events` otherwise; today is always from `events`, so no event is counted twice. The raw
 * rows are read one London day at a time through the `occurred_at` index, so the days already rolled up cost nothing.
 */
export function countsCte({ start, today }: Pick<AdminWindow, "start" | "today">) {
  return sql`
    counts as (
      select day, kind_key, type_key, country, signed_in, consented, standalone, events
        from daily_event_counts
       where day >= ${start}::date and day < ${today}::date
      union all
      select u.day, e.kind_key, p.type_key, e.country, e.signed_in, e.visitor_id is not null, e.standalone, 1
        from (
          select g.d::date as day
            from generate_series(${start}::date, ${today}::date, interval '1 day') as g(d)
            left join (
              select distinct day from daily_event_counts
               where day >= ${start}::date and day < ${today}::date
            ) r on r.day = g.d::date
           where r.day is null
        ) u
        cross join lateral (
          select kind_key, country, signed_in, visitor_id, standalone, puzzle_id
            from events
           where occurred_at >= (u.day::timestamp at time zone 'Europe/London')
             and occurred_at < ((u.day + 1)::timestamp at time zone 'Europe/London')
        ) e
        left join puzzles p on p.id = e.puzzle_id
    )`;
}

const ISO = 'YYYY-MM-DD"T"HH24:MI:SS"Z"';

/** A timestamptz as an ISO-8601 UTC string. */
export const isoOf = (column: string) =>
  sql.raw(`to_char(${column} at time zone 'UTC', '${ISO}')`);

/** A timestamp without time zone, which holds UTC, as an ISO-8601 UTC string. */
export const isoOfUtc = (column: string) => sql.raw(`to_char(${column}, '${ISO}')`);
