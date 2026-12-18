import "server-only";
import { sql } from "drizzle-orm";
import { VISIT_GAP_MINUTES } from "@/config/analytics";
import type { AdminRange } from "@/config/admin";
import { db } from "@/db";
import { isoOf, resolveWindow, windowStart, type Client } from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";
import { withSource, type VisitRow } from "@/utils/admin-journeys";
import { addDays } from "@/utils/london-time";

/**
 * Every visit of a consenting visitor in the range, newest first. A visit is not stored: it is a visitor's events in time
 * order, split where the gap to the previous one exceeds the visit gap, so a visit that crosses the start of the range is
 * cut there. Its source is its landing's tag, else its entry's referrer host.
 */
export async function getAdminJourneys(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start, today } = await resolveWindow(range, now, client);
  const { rows } = await client.execute<VisitRow>(sql`
    with ev as (
      select e.id, e.visitor_id, e.occurred_at, e.kind_key, e.path, e.referrer_host, e.utm_source,
             p.type_key || '/' || p.slug as puzzle
        from events e
        left join puzzles p on p.id = e.puzzle_id
       where e.visitor_id is not null
         and e.occurred_at >= ${windowStart(start)}
         and e.occurred_at < ${windowStart(addDays(today, 1))}
    ),
    gapped as (
      select *, case when occurred_at - lag(occurred_at) over w <= make_interval(mins => ${VISIT_GAP_MINUTES})
                     then 0 else 1 end as new_visit
        from ev
      window w as (partition by visitor_id order by occurred_at, id)
    ),
    numbered as (
      select *, sum(new_visit) over (partition by visitor_id order by occurred_at, id) as visit_no
        from gapped
    )
    select visitor_id::text as "visitor",
           ${isoOf("min(occurred_at)")} as "startedAt",
           (array_agg(utm_source order by occurred_at, id) filter (where kind_key = 'landing'))[1] as "tag",
           (array_agg(referrer_host order by occurred_at, id) filter (where kind_key = 'entry'))[1] as "referrerHost",
           coalesce(array_agg(path order by occurred_at, id) filter (where path is not null), '{}') as "paths",
           coalesce(array_agg(distinct puzzle) filter (where kind_key = 'puzzle_started'), '{}') as "started",
           coalesce(array_agg(distinct puzzle) filter (where kind_key = 'puzzle_solved'), '{}') as "solved"
      from numbered
     group by visitor_id, visit_no
     order by min(occurred_at) desc, visitor_id
  `);
  return rows.map(withSource);
}
