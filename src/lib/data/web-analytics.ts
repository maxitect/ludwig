import "server-only";
import { sql } from "drizzle-orm";
import {
  WEB_ANALYTICS_FIRST_DAY,
  WEB_ANALYTICS_WINDOW_DAYS,
  WEB_DIMENSIONS,
} from "@/config/analytics";
import { db } from "@/db";
import {
  webDailyDimensionValues,
  webDailyPaths,
  webDailyTotals,
  webDimensions,
} from "@/db/schema";
import { env } from "@/env";
import { fetchWebAnalytics, type WebBy, type WebRow } from "@/lib/vercel-analytics";
import { addDays, londonDate } from "@/utils/london-time";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
/** The pool, or a transaction when a caller needs several writes to stand or fall together. */
type Client = typeof db | Transaction;

export type WebDay = {
  day: string;
  total: WebRow | undefined;
  paths: WebRow[];
  dimensions: Record<(typeof WEB_DIMENSIONS)[number], WebRow[]>;
};

export type WebFetcher = (day: string, by: WebBy) => Promise<WebRow[]>;

export async function upsertWebDimensions(client: Client = db) {
  await client
    .insert(webDimensions)
    .values(WEB_DIMENSIONS.map((key, index) => ({ key, sort: index + 1 })))
    .onConflictDoUpdate({ target: webDimensions.key, set: { sort: sql`excluded.sort` } });
}

/** Fetches one day: the site-wide total, the top paths and the top values of each dimension. */
export async function fetchWebDay(fetchRows: WebFetcher, day: string): Promise<WebDay> {
  const [totals, paths, ...dimensions] = await Promise.all([
    fetchRows(day, "day"),
    fetchRows(day, "requestPath"),
    ...WEB_DIMENSIONS.map((by) => fetchRows(day, by)),
  ]);
  return {
    day,
    total: totals[0],
    paths,
    dimensions: Object.fromEntries(
      WEB_DIMENSIONS.map((by, index) => [by, dimensions[index]]),
    ) as WebDay["dimensions"],
  };
}

/** Replaces one day's rows with these, so a re-run adds nothing and a changed day is corrected. */
export async function storeWebDay(
  { day, total, paths, dimensions }: WebDay,
  client: Client = db,
) {
  await client.transaction(async (tx) => {
    await tx
      .insert(webDailyTotals)
      .values({ day, visitors: total?.visitors ?? 0, pageViews: total?.pageviews ?? 0 })
      .onConflictDoUpdate({
        target: webDailyTotals.day,
        set: { visitors: sql`excluded.visitors`, pageViews: sql`excluded.page_views` },
      });
    await tx.delete(webDailyPaths).where(sql`${webDailyPaths.day} = ${day}::date`);
    await tx
      .delete(webDailyDimensionValues)
      .where(sql`${webDailyDimensionValues.day} = ${day}::date`);
    const pathRows = paths.flatMap((row) =>
      row.requestPath === undefined
        ? []
        : [{ day, path: row.requestPath, visitors: row.visitors, pageViews: row.pageviews }],
    );
    if (pathRows.length > 0) await tx.insert(webDailyPaths).values(pathRows);
    const valueRows = WEB_DIMENSIONS.flatMap((by) =>
      dimensions[by].flatMap((row) =>
        row[by] === undefined
          ? []
          : [
              {
                dimensionKey: by,
                day,
                value: row[by],
                visitors: row.visitors,
                pageViews: row.pageviews,
              },
            ],
      ),
    );
    if (valueRows.length > 0) await tx.insert(webDailyDimensionValues).values(valueRows);
  });
}

/** The last day the API's UTC bucket and the London day are both over. */
export function lastCompleteWebDay(now: Date) {
  const utc = addDays(now.toISOString().slice(0, 10), -1);
  return [addDays(londonDate(now), -1), utc].sort()[0];
}

/** The days to import: after the last stored one up to the last complete one, never beyond what the API keeps nor before it went live. */
export function webDaysToImport(lastStored: string | null, now: Date) {
  const last = lastCompleteWebDay(now);
  const earliest = [addDays(last, 1 - WEB_ANALYTICS_WINDOW_DAYS), WEB_ANALYTICS_FIRST_DAY].sort()[1];
  const from = lastStored ? [addDays(lastStored, 1), earliest].sort()[1] : earliest;
  const days: string[] = [];
  for (let day = from; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

/**
 * The 08:00 cron's Web Analytics import: every complete day since the last stored one, upserted, so a missed run is
 * caught up and a second run adds nothing. Without `VERCEL_ANALYTICS_TOKEN` it logs and skips.
 */
export async function importWebAnalytics(
  now = new Date(),
  client: Client = db,
  token = env.VERCEL_ANALYTICS_TOKEN,
  fetchRows: WebFetcher | undefined = token
    ? (day, by) => fetchWebAnalytics(token, day, by)
    : undefined,
) {
  if (!fetchRows) {
    console.log("[web-analytics] VERCEL_ANALYTICS_TOKEN is not set: skipped");
    return { skipped: "no token" as const };
  }
  const {
    rows: [{ day: lastStored }],
  } = await client.execute<{ day: string | null }>(
    sql`select max(day)::text as day from web_daily_totals`,
  );
  const days = webDaysToImport(lastStored, now);
  for (const day of days) await storeWebDay(await fetchWebDay(fetchRows, day), client);
  return { imported: days.length };
}
