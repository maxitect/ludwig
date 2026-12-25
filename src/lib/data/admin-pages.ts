import "server-only";
import { sql } from "drizzle-orm";
import { HUB_TYPES, type AdminRange } from "@/config/admin";
import { db } from "@/db";
import { countsCte, resolveWindow, windowStart, type Client } from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";
import {
  classifyPath,
  OTHER_HOSTS,
  type PlayFigures,
  type SearchFigures,
  type TrafficFigures,
} from "@/utils/admin-pages";

/** A page's path without its query string or fragment; any other host's whole URL becomes one bucket. */
const foldedPath = sql`
  case when path ~ '^https?://' then ${OTHER_HOSTS} else regexp_replace(path, '[?#].*$', '') end
`;

const onlyPath = (only?: string) => (only ? sql`where path = ${only}` : sql``);

/** Search Console's days are Pacific Time. `last` is the latest day stored in the range, null when none is. */
export async function getAdminPagesSearch(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
  only?: string,
) {
  await requireAdmin();
  const { start, today } = await resolveWindow(range, now, client);
  const [pages, days] = await Promise.all([
    client.execute<SearchFigures & { path: string }>(sql`
      select path, sum(clicks)::integer as "clicks", sum(impressions)::integer as "impressions",
             sum(position * impressions) / nullif(sum(impressions), 0) as "position"
        from (
          select ${foldedPath} as path, clicks, impressions, position
            from search_daily_pages
           where day >= ${start}::date and day <= ${today}::date
        ) folded
        ${onlyPath(only)}
       group by path
    `),
    client.execute<{ last: string | null }>(sql`
      select max(day)::text as "last" from search_daily_totals
       where day >= ${start}::date and day <= ${today}::date
    `),
  ]);
  return {
    last: days.rows[0].last,
    figures: new Map(pages.rows.map(({ path, ...figures }) => [path, figures])),
  };
}

/** Web Analytics' days are UTC, and a day keeps its top 100 paths. Daily visitors are added up across days. */
export async function getAdminPagesTraffic(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
  only?: string,
) {
  await requireAdmin();
  const { start, today } = await resolveWindow(range, now, client);
  const { rows } = await client.execute<TrafficFigures & { path: string }>(sql`
    select path, sum(visitors)::integer as "visitors", sum(page_views)::integer as "pageViews"
      from (
        select ${foldedPath} as path, visitors, page_views
          from web_daily_paths
         where day >= ${start}::date and day <= ${today}::date
      ) folded
      ${onlyPath(only)}
     group by path
  `);
  return new Map(rows.map(({ path, ...figures }) => [path, figures]));
}

/**
 * Starts and solves of everyone, on London days. A puzzle's path takes its own events; a type page and the hub of a
 * type take the type's whole days (`daily_event_counts` where rolled up, `events` otherwise).
 */
export async function getAdminPagesPlay(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
  only?: string,
) {
  await requireAdmin();
  const window = await resolveWindow(range, now, client);
  const [puzzles, types] = await Promise.all([
    client.execute<PlayFigures & { path: string }>(sql`
      with viewed as (
        select distinct day, ${foldedPath} as path
          from web_daily_paths
         where day >= ${window.start}::date and day <= ${window.today}::date
      )
      select '/puzzles/' || p.type_key || '/' || p.slug as "path",
             count(*) filter (where e.kind_key = 'puzzle_started')::integer as "starts",
             count(*) filter (where e.kind_key = 'puzzle_solved')::integer as "solves",
             count(*) filter (where e.kind_key = 'puzzle_started' and v.day is not null)::integer as "viewedStarts"
        from events e join puzzles p on p.id = e.puzzle_id
        left join viewed v
          on v.day = (e.occurred_at at time zone 'Europe/London')::date
         and v.path = '/puzzles/' || p.type_key || '/' || p.slug
       where e.kind_key in ('puzzle_started', 'puzzle_solved')
         and e.occurred_at >= ${windowStart(window.start)}
         and (${only ?? null}::text is null or '/puzzles/' || p.type_key || '/' || p.slug = ${only ?? null})
       group by p.type_key, p.slug
    `),
    only && classifyPath(only).kind !== "type"
      ? { rows: [] }
      : client.execute<PlayFigures & { typeKey: string }>(sql`
      with ${countsCte(window)}
      select type_key as "typeKey",
             coalesce(sum(events) filter (where kind_key = 'puzzle_started'), 0)::integer as "starts",
             coalesce(sum(events) filter (where kind_key = 'puzzle_solved'), 0)::integer as "solves"
        from counts
       where type_key is not null and kind_key in ('puzzle_started', 'puzzle_solved')
       group by type_key
    `),
  ]);
  const figures = new Map<string, PlayFigures>(
    puzzles.rows.map(({ path, ...rest }) => [path, rest]),
  );
  for (const { typeKey, ...rest } of types.rows) {
    figures.set(`/puzzles/${typeKey}`, rest);
    for (const [hub, hubType] of Object.entries(HUB_TYPES)) if (hubType === typeKey) figures.set(hub, rest);
  }
  return only ? new Map([...figures].filter(([path]) => path === only)) : figures;
}
