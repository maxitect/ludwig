import "server-only";
import { sql } from "drizzle-orm";
import { SOLVERS_LIMIT, type AdminRange } from "@/config/admin";
import { db } from "@/db";
import {
  bucketOf,
  fillBuckets,
  isoOf,
  resolveWindow,
  windowStart,
  type Client,
} from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";

/** Every type with its published puzzles and the starts and solves of the range, from play events (everyone). */
export async function getAdminPuzzleTypes(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start } = await resolveWindow(range, now, client);
  const { rows } = await client.execute<{
    key: string;
    name: string;
    puzzles: number;
    starts: number;
    solves: number;
  }>(sql`
    with played as (
      select p.type_key,
             count(*) filter (where e.kind_key = 'puzzle_started')::integer as starts,
             count(*) filter (where e.kind_key = 'puzzle_solved')::integer as solves
        from events e join puzzles p on p.id = e.puzzle_id
       where e.kind_key in ('puzzle_started', 'puzzle_solved')
         and e.occurred_at >= ${windowStart(start)}
       group by p.type_key
    ), published as (
      select type_key, count(*)::integer as puzzles
        from puzzles where published_at <= now() group by type_key
    )
    select t.key, t.name, coalesce(published.puzzles, 0) as "puzzles",
           coalesce(played.starts, 0) as "starts", coalesce(played.solves, 0) as "solves"
      from puzzle_types t
      left join played on played.type_key = t.key
      left join published on published.type_key = t.key
     order by 4 desc, 5 desc, t.sort
  `);
  return rows;
}

/** A type's puzzles ranked by starts, then solves, in the range. `type` is null for an unknown key. */
export async function getAdminTypePuzzles(
  typeKey: string,
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start } = await resolveWindow(range, now, client);
  const [type, puzzles] = await Promise.all([
    client.execute<{ key: string; name: string }>(
      sql`select key, name from puzzle_types where key = ${typeKey}`,
    ),
    client.execute<{
      slug: string;
      title: string;
      difficulty: number;
      starts: number;
      solves: number;
    }>(sql`
      select p.slug, p.title, p.difficulty::integer as "difficulty",
             count(e.id) filter (where e.kind_key = 'puzzle_started')::integer as "starts",
             count(e.id) filter (where e.kind_key = 'puzzle_solved')::integer as "solves"
        from puzzles p
        left join events e on e.puzzle_id = p.id
             and e.kind_key in ('puzzle_started', 'puzzle_solved')
             and e.occurred_at >= ${windowStart(start)}
       where p.type_key = ${typeKey} and p.published_at <= now()
       group by p.id
       order by 4 desc, 5 desc, p.title
    `),
  ]);
  return { type: type.rows[0] ?? null, puzzles: puzzles.rows };
}

/** The puzzle's own details, or null when no such published puzzle exists. */
export async function getAdminPuzzle(
  typeKey: string,
  slug: string,
  client: Client = db,
) {
  await requireAdmin();
  const { rows } = await client.execute<{
    id: string;
    title: string;
    difficulty: number;
    typeName: string;
  }>(sql`
    select p.id, p.title, p.difficulty::integer as "difficulty", t.name as "typeName"
      from puzzles p join puzzle_types t on t.key = p.type_key
     where p.type_key = ${typeKey} and p.slug = ${slug} and p.published_at <= now()
  `);
  return rows[0] ?? null;
}

/** Starts and solves per bucket: from play events (everyone) and from attempts (accounts only). */
export async function getAdminPuzzleSeries(
  puzzleId: string,
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const window = await resolveWindow(range, now, client);
  const from = windowStart(window.start);
  const [played, attempted] = await Promise.all([
    client.execute<{ day: string; starts: number; solves: number }>(sql`
      select ${bucketOf(sql`(occurred_at at time zone 'Europe/London')::date`, window.bucket)}::text as "day",
             count(*) filter (where kind_key = 'puzzle_started')::integer as "starts",
             count(*) filter (where kind_key = 'puzzle_solved')::integer as "solves"
        from events
       where puzzle_id = ${puzzleId} and kind_key in ('puzzle_started', 'puzzle_solved')
         and occurred_at >= ${from}
       group by 1
    `),
    client.execute<{ day: string; starts: number; solves: number }>(sql`
      select day, sum(starts)::integer as "starts", sum(solves)::integer as "solves"
        from (
          select ${bucketOf(sql`(started_at at time zone 'Europe/London')::date`, window.bucket)}::text as day,
                 1 as starts, 0 as solves
            from attempts where puzzle_id = ${puzzleId} and started_at >= ${from}
          union all
          select ${bucketOf(sql`(completed_at at time zone 'Europe/London')::date`, window.bucket)}::text,
                 0, 1
            from attempts where puzzle_id = ${puzzleId} and completed_at >= ${from}
        ) a
       group by day
    `),
  ]);
  const empty = (day: string) => ({ day, starts: 0, solves: 0 });
  return {
    bucket: window.bucket,
    events: fillBuckets(window, played.rows, empty),
    accounts: fillBuckets(window, attempted.rows, empty),
  };
}

/**
 * Completion rate from play events in the range; median solve time and hints per solve from the accounts' attempts
 * completed in it; hints used from play events.
 */
export async function getAdminPuzzleStats(
  puzzleId: string,
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start } = await resolveWindow(range, now, client);
  const from = windowStart(start);
  const [played, solved] = await Promise.all([
    client.execute<{ starts: number; solves: number; hints: number }>(sql`
      select count(*) filter (where kind_key = 'puzzle_started')::integer as "starts",
             count(*) filter (where kind_key = 'puzzle_solved')::integer as "solves",
             count(*) filter (where kind_key = 'hint_used')::integer as "hints"
        from events where puzzle_id = ${puzzleId} and occurred_at >= ${from}
    `),
    client.execute<{ solves: number; medianMs: number | null; hintsPerSolve: number | null }>(sql`
      select count(*)::integer as "solves",
             round(percentile_cont(0.5) within group (order by a.duration_ms))::integer as "medianMs",
             round(avg((select count(*) from attempt_hints h where h.attempt_id = a.id)), 1)::float as "hintsPerSolve"
        from attempts a
       where a.puzzle_id = ${puzzleId} and a.completed_at >= ${from} and a.duration_ms is not null
    `),
  ]);
  return { played: played.rows[0], solved: solved.rows[0] };
}

/** The accounts that solved the puzzle, newest first, by display name. */
export async function getAdminPuzzleSolvers(
  puzzleId: string,
  client: Client = db,
) {
  await requireAdmin();
  const { rows } = await client.execute<{
    userId: string;
    name: string;
    completedAt: string;
    durationMs: number | null;
    hints: number;
  }>(sql`
    select u.id as "userId", u.name, ${isoOf("a.completed_at")} as "completedAt", a.duration_ms as "durationMs",
           (select count(*)::integer from attempt_hints h where h.attempt_id = a.id) as "hints"
      from attempts a join "user" u on u.id = a.user_id
     where a.puzzle_id = ${puzzleId} and a.completed_at is not null
     order by a.completed_at desc
     limit ${SOLVERS_LIMIT}
  `);
  return rows;
}
