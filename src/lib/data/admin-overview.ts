import "server-only";
import { sql } from "drizzle-orm";
import { TRAIL_VOLUME } from "@/config/trail";
import type { AdminRange } from "@/config/admin";
import { db } from "@/db";
import {
  bucketOf,
  countsCte,
  fillBuckets,
  resolveWindow,
  windowStart,
  type Client,
} from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";
import { addDays } from "@/utils/london-time";

const londonDay = (column: string) =>
  sql.raw(`(${column} at time zone 'UTC' at time zone 'Europe/London')::date`);

/** New accounts by `user.created_at`, and active accounts: those that started or solved a puzzle in the period. */
export async function getAdminAccountSeries(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = await resolveWindow(range, now, client);
  const { rows } = await client.execute<{ day: string; created: number; active: number }>(sql`
    with created as (
      select ${bucketOf(londonDay("created_at"), window.bucket)} as day, count(*)::integer as n
        from "user"
       where ${londonDay("created_at")} >= ${window.start}::date
       group by 1
    ), touched as (
      select user_id, (started_at at time zone 'Europe/London')::date as day
        from attempts where started_at >= ${windowStart(window.start)}
      union
      select user_id, (completed_at at time zone 'Europe/London')::date
        from attempts where completed_at >= ${windowStart(window.start)}
    ), active as (
      select ${bucketOf(sql`day`, window.bucket)} as day, count(distinct user_id)::integer as n
        from touched
       group by 1
    )
    select coalesce(c.day, a.day)::text as "day",
           coalesce(c.n, 0) as "created", coalesce(a.n, 0) as "active"
      from created c full join active a on a.day = c.day
  `);
  return {
    bucket: window.bucket,
    points: fillBuckets(window, rows, (day) => ({ day, created: 0, active: 0 })),
  };
}

/** Play events (starts and solves) from visitors who accepted the cookie, and all of them, per bucket. */
export async function getAdminConsentSeries(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = await resolveWindow(range, now, client);
  const { rows } = await client.execute<{ day: string; consented: number; play: number }>(sql`
    with ${countsCte(window)}
    select ${bucketOf(sql`day`, window.bucket)}::text as "day",
           coalesce(sum(events) filter (where consented), 0)::integer as "consented",
           coalesce(sum(events), 0)::integer as "play"
      from counts
     where kind_key in ('puzzle_started', 'puzzle_solved')
     group by 1
  `);
  return {
    bucket: window.bucket,
    points: fillBuckets(window, rows, (day) => ({ day, consented: 0, play: 0 })),
  };
}

/** Each trail step's starts and solves from play events, and the size of the reminder list (never an address). */
export async function getAdminTrail(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start } = await resolveWindow(range, now, client);
  const [steps, reminders] = await Promise.all([
    client.execute<{
      step: number;
      typeKey: string;
      slug: string;
      title: string;
      starts: number;
      solves: number;
    }>(sql`
      select p.volume_position as "step", p.type_key as "typeKey", p.slug, p.title,
             count(e.id) filter (where e.kind_key = 'puzzle_started')::integer as "starts",
             count(e.id) filter (where e.kind_key = 'puzzle_solved')::integer as "solves"
        from volumes v
        join puzzles p on p.volume_id = v.id
        left join events e on e.puzzle_id = p.id
             and e.kind_key in ('puzzle_started', 'puzzle_solved')
             and e.occurred_at >= ${windowStart(start)}
       where v.slug = ${TRAIL_VOLUME}
       group by p.id
       order by p.volume_position
    `),
    client.execute<{ signedUp: number; confirmed: number; reminded: number }>(sql`
      select count(*)::integer as "signedUp",
             count(confirmed_at)::integer as "confirmed",
             count(reminded_at)::integer as "reminded"
        from trail_reminders
    `),
  ]);
  return { steps: steps.rows, reminders: reminders.rows[0] };
}

/** Emails where a send is recorded: the trail reminder's `reminded_at`, and the latest digest and nudge of each account. */
export async function getAdminEmails(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start } = await resolveWindow(range, now, client);
  const from = windowStart(start);
  const { rows } = await client.execute<{ reminders: number; digests: number; nudges: number }>(sql`
    select (select count(*) from trail_reminders where reminded_at >= ${from})::integer as "reminders",
           (select count(*) from user_settings where digest_sent_at >= ${from})::integer as "digests",
           (select count(*) from user_settings where nudge_sent_at >= ${from})::integer as "nudges"
  `);
  return rows[0];
}

export async function getAdminAccountTotals(client: Client = db) {
  await requireAdmin();
  const { rows } = await client.execute<{ accounts: number; verified: number }>(sql`
    select count(*)::integer as "accounts",
           count(*) filter (where email_verified)::integer as "verified"
      from "user"
  `);
  return rows[0];
}

/** The install offer's funnel, launches of the installed app, and starts and solves by where they were played (T309). */
export async function getAdminAppTotals(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = await resolveWindow(range, now, client);
  const { rows } = await client.execute<{
    offered: number;
    prompted: number;
    installed: number;
    launches: number;
    appStarts: number;
    appSolves: number;
    browserStarts: number;
    browserSolves: number;
  }>(sql`
    with ${countsCte(window)}
    select
      coalesce(sum(events) filter (where kind_key = 'install_offered'), 0)::integer as "offered",
      coalesce(sum(events) filter (where kind_key = 'install_prompted'), 0)::integer as "prompted",
      coalesce(sum(events) filter (where kind_key = 'installed'), 0)::integer as "installed",
      coalesce(sum(events) filter (where kind_key = 'app_opened'), 0)::integer as "launches",
      coalesce(sum(events) filter (where standalone and kind_key = 'puzzle_started'), 0)::integer as "appStarts",
      coalesce(sum(events) filter (where standalone and kind_key = 'puzzle_solved'), 0)::integer as "appSolves",
      coalesce(sum(events) filter (where not standalone and kind_key = 'puzzle_started'), 0)::integer as "browserStarts",
      coalesce(sum(events) filter (where not standalone and kind_key = 'puzzle_solved'), 0)::integer as "browserSolves"
    from counts
  `);
  return rows[0];
}

export async function getAdminAppLaunches(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = await resolveWindow(range, now, client);
  const { rows } = await client.execute<{ day: string; launches: number }>(sql`
    with ${countsCte(window)}
    select ${bucketOf(sql`day`, window.bucket)}::text as "day", sum(events)::integer as "launches"
      from counts
     where kind_key = 'app_opened'
     group by 1
  `);
  return {
    bucket: window.bucket,
    points: fillBuckets(window, rows, (day) => ({ day, launches: 0 })),
  };
}

/**
 * The consenting visitors seen in the range, split by whether they have ever opened the installed app, with each group's
 * solves in the range. `firstOpened` are those whose first opening falls in the range: the nearest thing to an install
 * where the browser reports none.
 */
export async function getAdminAppVisitors(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start, today } = await resolveWindow(range, now, client);
  const { rows } = await client.execute<{
    openers: number;
    firstOpened: number;
    openerSolves: number;
    others: number;
    otherSolves: number;
  }>(sql`
    with seen as (
      select visitor_id, count(*) filter (where kind_key = 'puzzle_solved') as solves
        from events
       where visitor_id is not null
         and occurred_at >= ${windowStart(start)}
         and occurred_at < ${windowStart(addDays(today, 1))}
       group by 1
    ), opened as (
      select e.visitor_id, min(e.occurred_at) as first_opened
        from events e
        join seen s on s.visitor_id = e.visitor_id
       where e.kind_key = 'app_opened' and e.occurred_at < ${windowStart(addDays(today, 1))}
       group by 1
    )
    select count(o.visitor_id)::integer as "openers",
           count(*) filter (where o.first_opened >= ${windowStart(start)})::integer as "firstOpened",
           coalesce(sum(s.solves) filter (where o.visitor_id is not null), 0)::integer as "openerSolves",
           count(*) filter (where o.visitor_id is null)::integer as "others",
           coalesce(sum(s.solves) filter (where o.visitor_id is null), 0)::integer as "otherSolves"
      from seen s
      left join opened o on o.visitor_id = s.visitor_id
  `);
  return rows[0];
}
