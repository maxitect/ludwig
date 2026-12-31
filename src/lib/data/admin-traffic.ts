import "server-only";
import { sql } from "drizzle-orm";
import {
  TOP_DIMENSION_LIMIT,
  TOP_PATHS_LIMIT,
  type AdminRange,
} from "@/config/admin";
import { WEB_DIMENSIONS, type WebDimension } from "@/config/analytics";
import { db } from "@/db";
import { webDailyTotals } from "@/db/schema";
import {
  bucketOf,
  fillBuckets,
  resolveStoredWindow,
  type Client,
} from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";

/**
 * Page views and visitors per bucket up to `end`, the last day stored, and how many days of the range are stored. A
 * bucket with none is `null`. Daily visitors are not additive across days. `without` takes that country's figures
 * off each day; a day with no row for it is left as it is.
 */
export async function getAdminTrafficSeries(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
  without?: string,
) {
  await requireAdmin();
  const window = await resolveStoredWindow(range, now, webDailyTotals, client);
  const [series, coverage] = await Promise.all([
    client.execute<{ day: string; visitors: number; pageViews: number }>(sql`
      select ${bucketOf(sql`t.day`, window.bucket)}::text as "day",
             sum(t.visitors - coalesce(c.visitors, 0))::integer as "visitors",
             sum(t.page_views - coalesce(c.page_views, 0))::integer as "pageViews"
        from web_daily_totals t
        left join web_daily_dimension_values c
          on c.day = t.day and c.dimension_key = 'country' and c.value = ${without ?? null}
       where t.day >= ${window.start}::date and t.day <= ${window.today}::date
       group by 1
    `),
    client.execute<{ days: number; first: string | null; last: string | null }>(sql`
      select count(*)::integer as "days", min(day)::text as "first", max(day)::text as "last"
        from web_daily_totals
       where day >= ${window.start}::date and day <= ${window.today}::date
    `),
  ]);
  return {
    bucket: window.bucket,
    end: window.today,
    points: fillBuckets<{ day: string; visitors: number | null; pageViews: number | null }>(
      window,
      series.rows,
      (day) => ({ day, visitors: null, pageViews: null }),
    ),
    coverage: coverage.rows[0],
  };
}

async function topPaths(
  range: AdminRange,
  now: Date,
  client: Client,
  goLinks: boolean,
) {
  const { start, today } = await resolveStoredWindow(range, now, webDailyTotals, client);
  const { rows } = await client.execute<{ path: string; visitors: number; pageViews: number }>(sql`
    select path, sum(visitors)::integer as "visitors", sum(page_views)::integer as "pageViews"
      from web_daily_paths
     where day >= ${start}::date and day <= ${today}::date
       and (path like '/go/%') = ${goLinks}
     group by path
     order by 3 desc, path
     limit ${TOP_PATHS_LIMIT}
  `);
  return rows;
}

export async function getAdminTopPaths(range: AdminRange, now = new Date(), client: Client = db) {
  await requireAdmin();
  return topPaths(range, now, client, false);
}

/** The `/go/<tag>` links, each a landing path of its own. */
export async function getAdminGoLinks(range: AdminRange, now = new Date(), client: Client = db) {
  await requireAdmin();
  return topPaths(range, now, client, true);
}

/** Every country stored in the range, most visitors first: the ones that can be left out. */
export async function getAdminTrafficCountries(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start, today } = await resolveStoredWindow(range, now, webDailyTotals, client);
  const { rows } = await client.execute<{ value: string }>(sql`
    select value
      from web_daily_dimension_values
     where dimension_key = 'country' and value <> ''
       and day >= ${start}::date and day <= ${today}::date
     group by value
     order by sum(visitors) desc, value
  `);
  return rows.map(({ value }) => value);
}

/** The top values of each dimension by page views. An empty value is a visit with none (direct, for a referrer). */
export async function getAdminTrafficDimensions(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { start, today } = await resolveStoredWindow(range, now, webDailyTotals, client);
  const { rows } = await client.execute<{
    dimension: WebDimension;
    value: string;
    visitors: number;
    pageViews: number;
  }>(sql`
    select dimension as "dimension", value, visitors as "visitors", page_views as "pageViews"
      from (
        select d.dimension_key as dimension, d.value,
               sum(d.visitors)::integer as visitors, sum(d.page_views)::integer as page_views,
               row_number() over (
                 partition by d.dimension_key order by sum(d.page_views) desc, d.value
               ) as rank
          from web_daily_dimension_values d
         where d.day >= ${start}::date and d.day <= ${today}::date
         group by d.dimension_key, d.value
      ) ranked
     where rank <= ${TOP_DIMENSION_LIMIT}
     order by dimension, rank
  `);
  return Object.fromEntries(
    WEB_DIMENSIONS.map((key) => [key, rows.filter(({ dimension }) => dimension === key)]),
  ) as Record<WebDimension, typeof rows>;
}
