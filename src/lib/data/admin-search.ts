import "server-only";
import { sql } from "drizzle-orm";
import {
  SEARCH_ROWS_LIMIT,
  TOP_DIMENSION_LIMIT,
  parseSearchOrder,
  type AdminRange,
  type SearchOrder,
} from "@/config/admin";
import { SEARCH_DIMENSIONS, type SearchDimension } from "@/config/search-console";
import { db } from "@/db";
import { searchDailyTotals } from "@/db/schema";
import { bucketOf, fillBuckets, isoOf, resolveStoredWindow, type Client } from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";

/** Position over several days is the average of the days' positions, weighted by impressions. */
const FIGURES = sql`
  sum(clicks)::integer as "clicks",
  sum(impressions)::integer as "impressions",
  sum(clicks)::float8 / nullif(sum(impressions), 0) as "ctr",
  sum(position * impressions) / nullif(sum(impressions), 0) as "position"
`;

type Figures = {
  clicks: number;
  impressions: number;
  ctr: number | null;
  position: number | null;
};

/** The property's totals per bucket and over the range. Search Console's days are Pacific Time. */
export async function getAdminSearchSeries(range: AdminRange, now = new Date(), client: Client = db) {
  await requireAdmin();
  const window = await resolveStoredWindow(range, now, searchDailyTotals, client);
  const inRange = sql`day >= ${window.start}::date and day <= ${window.today}::date`;
  const [series, totals] = await Promise.all([
    client.execute<Figures & { day: string }>(sql`
      select ${bucketOf(sql`day`, window.bucket)}::text as "day", ${FIGURES}
        from search_daily_totals
       where ${inRange}
       group by 1
    `),
    client.execute<Figures & { days: number; first: string | null; last: string | null }>(sql`
      select ${FIGURES}, count(*)::integer as "days", min(day)::text as "first", max(day)::text as "last"
        from search_daily_totals
       where ${inRange}
    `),
  ]);
  return {
    bucket: window.bucket,
    end: window.today,
    points: fillBuckets<{ day: string } & { [K in keyof Figures]: Figures[K] | null }>(
      window,
      series.rows,
      (day) => ({ day, clicks: null, impressions: null, ctr: null, position: null }),
    ),
    totals: totals.rows[0],
  };
}

const SORT_COLUMN = {
  clicks: sql.raw(`"clicks"`),
  impressions: sql.raw(`"impressions"`),
  ctr: sql.raw(`"ctr"`),
  position: sql.raw(`"position"`),
};

const orderOf = ({ sort, descending }: SearchOrder) =>
  sql`${SORT_COLUMN[sort]} ${sql.raw(descending ? "desc" : "asc")} nulls last`;

export async function getAdminSearchQueries(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
  order: SearchOrder = parseSearchOrder(),
) {
  await requireAdmin();
  const { start, today } = await resolveStoredWindow(range, now, searchDailyTotals, client);
  const { rows } = await client.execute<Figures & { query: string }>(sql`
    select query as "query", ${FIGURES}
      from search_daily_queries
     where day >= ${start}::date and day <= ${today}::date
     group by query
     order by ${orderOf(order)}, "impressions" desc, query
     limit ${SEARCH_ROWS_LIMIT}
  `);
  return rows;
}

/** A page that is a puzzle carries its type and slug, for the link to its admin view. */
export async function getAdminSearchPages(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
  order: SearchOrder = parseSearchOrder(),
) {
  await requireAdmin();
  const { start, today } = await resolveStoredWindow(range, now, searchDailyTotals, client);
  const { rows } = await client.execute<
    Figures & { path: string; typeKey: string | null; slug: string | null }
  >(sql`
    with top as (
      select path as "path", ${FIGURES}
        from search_daily_pages
       where day >= ${start}::date and day <= ${today}::date
       group by path
       order by ${orderOf(order)}, "impressions" desc, path
       limit ${SEARCH_ROWS_LIMIT}
    )
    select top.*, p.type_key as "typeKey", p.slug as "slug"
      from top
      left join puzzles p
        on p.type_key = split_part(top.path, '/', 3) and p.slug = split_part(top.path, '/', 4)
       and top.path = '/puzzles/' || p.type_key || '/' || p.slug
     order by ${orderOf(order)}, "impressions" desc, "path"
  `);
  return rows;
}

export async function getAdminSearchDimensions(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start, today } = await resolveStoredWindow(range, now, searchDailyTotals, client);
  const { rows } = await client.execute<{
    dimension: SearchDimension;
    value: string;
    clicks: number;
    impressions: number;
  }>(sql`
    select dimension as "dimension", value as "value", clicks as "clicks", impressions as "impressions"
      from (
        select dimension, value,
               sum(clicks)::integer as clicks, sum(impressions)::integer as impressions,
               row_number() over (
                 partition by dimension order by sum(impressions) desc, value
               ) as rank
          from search_daily_dimension_values
         where day >= ${start}::date and day <= ${today}::date
         group by dimension, value
      ) ranked
     where rank <= ${TOP_DIMENSION_LIMIT}
     order by dimension, rank
  `);
  return Object.fromEntries(
    SEARCH_DIMENSIONS.map((key) => [key, rows.filter(({ dimension }) => dimension === key)]),
  ) as Record<SearchDimension, typeof rows>;
}

/** The latest reading of the sitemap. It does not follow the range. */
export async function getAdminSitemapStatus(client: Client = db) {
  await requireAdmin();
  const { rows } = await client.execute<{
    day: string;
    lastSubmitted: string | null;
    lastDownloaded: string | null;
    isPending: boolean;
    errors: number;
    warnings: number;
    contents: { type: string; submitted: number }[];
  }>(sql`
    select s.day::text as "day",
           ${isoOf("s.last_submitted_at")} as "lastSubmitted",
           ${isoOf("s.last_downloaded_at")} as "lastDownloaded",
           s.is_pending as "isPending", s.errors, s.warnings,
           coalesce(
             (select json_agg(json_build_object('type', c.type, 'submitted', c.submitted) order by c.type)
                from search_sitemap_contents c where c.day = s.day),
             '[]'
           ) as "contents"
      from search_sitemap_days s
     order by s.day desc
     limit 1
  `);
  return rows[0] ?? null;
}

/** The sitemap's pages grouped by what Google last said of each. It does not follow the range. */
export async function getAdminIndexCoverage(client: Client = db) {
  await requireAdmin();
  const { rows } = await client.execute<{
    coverageState: string | null;
    indexed: boolean | null;
    pages: number;
    paths: string[];
    oldestCheck: string | null;
  }>(sql`
    select coverage_state as "coverageState",
           verdict = 'PASS' as "indexed",
           count(*)::integer as "pages",
           json_agg(path order by path) as "paths",
           ${isoOf("min(checked_at)")} as "oldestCheck"
      from search_index_pages
     group by 1, 2
     order by 2 desc nulls last, 3 desc, 1
  `);
  const checked = rows.filter(({ coverageState }) => coverageState !== null);
  const count = (groups: typeof rows) => groups.reduce((sum, { pages }) => sum + pages, 0);
  return {
    total: count(rows),
    checked: count(checked),
    indexed: count(checked.filter(({ indexed }) => indexed)),
    groups: checked,
  };
}
