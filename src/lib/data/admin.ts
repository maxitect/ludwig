import "server-only";
import { sql } from "drizzle-orm";
import {
  FUNNEL_LIMIT,
  TOP_COUNTRIES_LIMIT,
  TOP_PUZZLES_LIMIT,
  type AdminRange,
} from "@/config/admin";
import { db } from "@/db";
import { requireAdmin } from "@/lib/data/user";
import { addDays, londonDate } from "@/utils/london-time";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Client = typeof db | Transaction;

/** The London days a range covers: `days` days ending today, today included. */
function windowOf(days: AdminRange, now: Date) {
  const today = londonDate(now);
  return { today, start: addDays(today, 1 - days) };
}

/**
 * One row per day, kind, type, country, signed-in and consent group. A day comes from `daily_event_counts` when it
 * has rows there and from `events` otherwise; today is always from `events`, so no event is counted twice.
 */
function countsCte({ start, today }: { start: string; today: string }) {
  return sql`
    counts as (
      select day, kind_key, type_key, country, signed_in, consented, events
        from daily_event_counts
       where day >= ${start}::date and day < ${today}::date
      union all
      select (e.occurred_at at time zone 'Europe/London')::date, e.kind_key, p.type_key, e.country,
             e.signed_in, e.visitor_id is not null, 1
        from events e
        left join puzzles p on p.id = e.puzzle_id
       where e.occurred_at >= (${start}::date::timestamp at time zone 'Europe/London')
         and (e.occurred_at at time zone 'Europe/London')::date not in (
           select day from daily_event_counts where day >= ${start}::date and day < ${today}::date
         )
    )`;
}

const windowStart = (start: string) =>
  sql`(${start}::date::timestamp at time zone 'Europe/London')`;

export async function getAdminTiles(
  days: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = windowOf(days, now);
  const { rows } = await client.execute<{
    starts: number;
    solves: number;
    hints: number;
    shares: number;
    consentedPlay: number;
    play: number;
    newAccounts: number;
  }>(sql`
    with ${countsCte(window)}
    select
      coalesce(sum(events) filter (where kind_key = 'puzzle_started'), 0)::integer as "starts",
      coalesce(sum(events) filter (where kind_key = 'puzzle_solved'), 0)::integer as "solves",
      coalesce(sum(events) filter (where kind_key = 'hint_used'), 0)::integer as "hints",
      coalesce(sum(events) filter (where kind_key = 'shared'), 0)::integer as "shares",
      coalesce(sum(events) filter (where consented and kind_key in ('puzzle_started', 'puzzle_solved')), 0)::integer as "consentedPlay",
      coalesce(sum(events) filter (where kind_key in ('puzzle_started', 'puzzle_solved')), 0)::integer as "play",
      (select count(*)::integer from "user"
        where (created_at at time zone 'UTC' at time zone 'Europe/London')::date >= ${window.start}::date) as "newAccounts"
    from counts
  `);
  return rows[0];
}

export async function getAdminDaily(
  days: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = windowOf(days, now);
  const { rows } = await client.execute<{
    day: string;
    starts: number;
    solves: number;
  }>(sql`
    with ${countsCte(window)}
    select day::text as "day",
           coalesce(sum(events) filter (where kind_key = 'puzzle_started'), 0)::integer as "starts",
           coalesce(sum(events) filter (where kind_key = 'puzzle_solved'), 0)::integer as "solves"
      from counts
     group by day
  `);
  const byDay = new Map(rows.map((row) => [row.day, row]));
  return Array.from({ length: days }, (_, index) => {
    const day = addDays(window.start, index);
    return { day, starts: byDay.get(day)?.starts ?? 0, solves: byDay.get(day)?.solves ?? 0 };
  });
}

export async function getAdminTypes(
  days: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = windowOf(days, now);
  const { rows } = await client.execute<{
    key: string;
    name: string;
    signedInStarts: number;
    signedInSolves: number;
    signedOutStarts: number;
    signedOutSolves: number;
  }>(sql`
    with ${countsCte(window)}
    select t.key, t.name,
           coalesce(sum(c.events) filter (where c.signed_in and c.kind_key = 'puzzle_started'), 0)::integer as "signedInStarts",
           coalesce(sum(c.events) filter (where c.signed_in and c.kind_key = 'puzzle_solved'), 0)::integer as "signedInSolves",
           coalesce(sum(c.events) filter (where not c.signed_in and c.kind_key = 'puzzle_started'), 0)::integer as "signedOutStarts",
           coalesce(sum(c.events) filter (where not c.signed_in and c.kind_key = 'puzzle_solved'), 0)::integer as "signedOutSolves"
      from counts c
      join puzzle_types t on t.key = c.type_key
     where c.kind_key in ('puzzle_started', 'puzzle_solved')
     group by t.key, t.name, t.sort
     order by sum(c.events) filter (where c.kind_key = 'puzzle_started') desc nulls last, t.sort
  `);
  return rows;
}

export async function getAdminTopPuzzles(
  days: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start } = windowOf(days, now);
  const { rows } = await client.execute<{
    id: string;
    title: string;
    typeName: string;
    starts: number;
    solves: number;
  }>(sql`
    select p.id, p.title, t.name as "typeName",
           count(*) filter (where e.kind_key = 'puzzle_started')::integer as "starts",
           count(*) filter (where e.kind_key = 'puzzle_solved')::integer as "solves"
      from events e
      join puzzles p on p.id = e.puzzle_id
      join puzzle_types t on t.key = p.type_key
     where e.kind_key in ('puzzle_started', 'puzzle_solved')
       and e.occurred_at >= ${windowStart(start)}
     group by p.id, p.title, t.name
     order by 4 desc, 5 desc, p.title
     limit ${TOP_PUZZLES_LIMIT}
  `);
  return rows;
}

/** Landing to start to solve per campaign. Only a consenting visitor's landing can be tied to what it did next. */
export async function getAdminFunnel(
  days: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start } = windowOf(days, now);
  const { rows } = await client.execute<{
    source: string;
    campaign: string;
    landings: number;
    starts: number;
    solves: number;
  }>(sql`
    with landings as (
      select visitor_id, utm_source, coalesce(utm_campaign, '') as campaign, min(occurred_at) as landed_at
        from events
       where kind_key = 'landing' and visitor_id is not null
         and occurred_at >= ${windowStart(start)}
       group by 1, 2, 3
    )
    select l.utm_source as "source", l.campaign,
           count(*)::integer as "landings",
           (count(*) filter (where exists (
             select 1 from events e where e.visitor_id = l.visitor_id
                and e.kind_key = 'puzzle_started' and e.occurred_at >= l.landed_at)))::integer as "starts",
           (count(*) filter (where exists (
             select 1 from events e where e.visitor_id = l.visitor_id
                and e.kind_key = 'puzzle_solved' and e.occurred_at >= l.landed_at)))::integer as "solves"
      from landings l
     group by 1, 2
     order by 3 desc, 1, 2
     limit ${FUNNEL_LIMIT}
  `);
  return rows;
}

export async function getAdminAudience(
  days: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = windowOf(days, now);
  const [countries, devices] = await Promise.all([
    client.execute<{ country: string | null; starts: number }>(sql`
      with ${countsCte(window)}
      select country, sum(events)::integer as "starts"
        from counts
       where kind_key = 'puzzle_started'
       group by country
       order by 2 desc, country nulls last
       limit ${TOP_COUNTRIES_LIMIT}
    `),
    client.execute<{ device: string; starts: number }>(sql`
      select device_type::text as "device", count(*)::integer as "starts"
        from events
       where kind_key = 'puzzle_started'
         and occurred_at >= ${windowStart(window.start)}
       group by 1
       order by 2 desc, 1
    `),
  ]);
  return { countries: countries.rows, devices: devices.rows };
}
