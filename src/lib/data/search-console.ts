import "server-only";
import { asc, eq, notInArray, sql } from "drizzle-orm";
import {
  INSPECTION_BATCH,
  INSPECTION_CONCURRENCY,
  INSPECTION_FAILURE_LIMIT,
  SEARCH_CONSOLE_HISTORY_DAYS,
  SEARCH_CONSOLE_PAGE_SIZE,
  SEARCH_DIMENSIONS,
  SEARCH_IMPORT_BUDGET_MS,
  SEARCH_STUCK_PAGE_DAYS,
} from "@/config/search-console";
import { SITE_URL } from "@/config/site";
import { db } from "@/db";
import {
  searchDailyDimensionValues,
  searchDailyPages,
  searchDailyQueries,
  searchDailyTotals,
  searchIndexPages,
  searchSitemapContents,
  searchSitemapDays,
} from "@/db/schema";
import { env } from "@/env";
import {
  createSearchConsole,
  SearchConsoleError,
  type SearchConsole,
  type SearchQuery,
  type SearchRow,
} from "@/lib/search-console";
import { reportJobError } from "@/lib/sentry/report";
import { addDays, londonDate } from "@/utils/london-time";
import { causedByOutage, OUTAGE_DIGEST } from "@/utils/outage";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Client = typeof db | Transaction;

/** Postgres allows 65,535 parameters a statement. */
const INSERT_CHUNK = 5_000;

const chunks = <T>(rows: T[]) =>
  Array.from({ length: Math.ceil(rows.length / INSERT_CHUNK) }, (_, index) =>
    rows.slice(index * INSERT_CHUNK, (index + 1) * INSERT_CHUNK),
  );

/** Google's day: Search Console dates are Pacific Time. */
export const pacificDate = (instant: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(instant);

/** Pages through a query until a short page says there is no more. */
async function allRows(
  api: Pick<SearchConsole, "query">,
  query: Pick<SearchQuery, "startDate" | "endDate" | "dimensions">,
) {
  const rows: SearchRow[] = [];
  for (;;) {
    const page = await api.query({
      ...query,
      rowLimit: SEARCH_CONSOLE_PAGE_SIZE,
      startRow: rows.length,
    });
    rows.push(...page);
    if (page.length < SEARCH_CONSOLE_PAGE_SIZE) return rows;
  }
}

/** The path on the canonical origin. Another host of the Domain property keeps its whole URL, so two never merge. */
export const pagePath = (url: string) =>
  url.startsWith(`${SITE_URL}/`) ? url.slice(SITE_URL.length) : url;

const figures = ({ clicks, impressions, position }: SearchRow) => ({ clicks, impressions, position });

async function fetchSearchDay(api: Pick<SearchConsole, "query">, day: string) {
  const range = { startDate: day, endDate: day };
  const [totals, queries, pages, ...dimensions] = await Promise.all([
    allRows(api, range),
    allRows(api, { ...range, dimensions: ["query"] }),
    allRows(api, { ...range, dimensions: ["page"] }),
    ...SEARCH_DIMENSIONS.map((dimension) => allRows(api, { ...range, dimensions: [dimension] })),
  ]);
  return { day, total: totals[0], queries, pages, dimensions };
}

/** Replaces one day's rows with these, so a re-run adds nothing. */
async function storeSearchDay(
  { day, total, queries, pages, dimensions }: Awaited<ReturnType<typeof fetchSearchDay>>,
  client: Client,
) {
  await client.transaction(async (tx) => {
    await tx.delete(searchDailyTotals).where(eq(searchDailyTotals.day, day));
    await tx.insert(searchDailyTotals).values({ day, ...figures(total) });
    for (const chunk of chunks(queries)) {
      await tx
        .insert(searchDailyQueries)
        .values(chunk.map((row) => ({ day, query: row.keys![0], ...figures(row) })));
    }
    for (const chunk of chunks(pages)) {
      await tx
        .insert(searchDailyPages)
        .values(chunk.map((row) => ({ day, path: pagePath(row.keys![0]), ...figures(row) })));
    }
    const values = SEARCH_DIMENSIONS.flatMap((dimension, index) =>
      dimensions[index].map((row) => ({ day, dimension, value: row.keys![0], ...figures(row) })),
    );
    for (const chunk of chunks(values)) await tx.insert(searchDailyDimensionValues).values(chunk);
  });
}

/**
 * Every final day after the last stored one, oldest first, so a run cut off by its deadline is finished by the next.
 * `everything` ignores what is stored and asks for all the API holds, for the backfill.
 * A `date` query only discovers which days Google holds; each day's totals come from a query with no dimensions.
 */
export async function importSearchPerformance(
  api: Pick<SearchConsole, "query">,
  { now = new Date(), client = db as Client, deadline = Infinity, everything = false } = {},
) {
  const {
    rows: [{ day: lastStored }],
  } = await client.execute<{ day: string | null }>(
    sql`select max(day)::text as day from search_daily_totals`,
  );
  const today = pacificDate(now);
  const startDate =
    lastStored && !everything
      ? addDays(lastStored, 1)
      : addDays(today, -SEARCH_CONSOLE_HISTORY_DAYS);
  if (startDate > today) return [];
  const found = await allRows(api, { startDate, endDate: today, dimensions: ["date"] });
  const days = found.map((row) => row.keys![0]).sort();
  const stored: string[] = [];
  for (const day of days) {
    if (Date.now() >= deadline) break;
    const fetched = await fetchSearchDay(api, day);
    if (!fetched.total) break;
    await storeSearchDay(fetched, client);
    stored.push(day);
  }
  return stored;
}

export async function importSitemapStatus(
  api: Pick<SearchConsole, "sitemap">,
  { now = new Date(), client = db as Client } = {},
) {
  const { lastSubmitted, lastDownloaded, isPending, errors, warnings, contents } = await api.sitemap();
  const row = {
    lastSubmittedAt: lastSubmitted ? new Date(lastSubmitted) : null,
    lastDownloadedAt: lastDownloaded ? new Date(lastDownloaded) : null,
    isPending,
    errors,
    warnings,
  };
  const day = londonDate(now);
  await client.transaction(async (tx) => {
    await tx
      .insert(searchSitemapDays)
      .values({ day, ...row })
      .onConflictDoUpdate({ target: searchSitemapDays.day, set: row });
    await tx.delete(searchSitemapContents).where(eq(searchSitemapContents.day, day));
    if (contents.length > 0) {
      await tx.insert(searchSitemapContents).values(contents.map((content) => ({ day, ...content })));
    }
  });
}

/** The table holds exactly the sitemap's paths. An empty list is a fault upstream, never an empty site. */
async function syncIndexPaths(paths: string[], client: Client) {
  if (paths.length === 0) throw new Error("The sitemap lists no pages");
  await client.transaction(async (tx) => {
    await tx.delete(searchIndexPages).where(notInArray(searchIndexPages.path, paths));
    for (const chunk of chunks(paths)) {
      await tx
        .insert(searchIndexPages)
        .values(chunk.map((path) => ({ path })))
        .onConflictDoNothing();
    }
  });
}

/**
 * The pages left far behind the rest: checked long before the median page. A page never checked has no date
 * to compare, so it is not among them.
 */
async function stalePaths(client: Client) {
  const { rows } = await client.execute<{ path: string }>(sql`
    select path from search_index_pages
     where checked_at < (select percentile_disc(0.5) within group (order by checked_at) from search_index_pages)
           - make_interval(days => ${SEARCH_STUCK_PAGE_DAYS})
     order by path
  `);
  return rows.map(({ path }) => path);
}

/**
 * Inspects the paths checked longest ago, unchecked ones first, and updates their rows in place.
 * `stuck` holds the failed paths that this run left stale for the first time, so each is named once.
 */
export async function inspectSitemapPages(
  api: Pick<SearchConsole, "inspect">,
  paths: string[],
  { client = db as Client, deadline = Infinity, batch = INSPECTION_BATCH } = {},
) {
  await syncIndexPaths(paths, client);
  const staleBefore = new Set(await stalePaths(client));
  const queue = await client
    .select({ path: searchIndexPages.path })
    .from(searchIndexPages)
    .orderBy(sql`${searchIndexPages.checkedAt} asc nulls first`, asc(searchIndexPages.path))
    .limit(batch);
  let inspected = 0;
  const failures = new Set<string>();
  let failedInARow = 0;
  let limitHit = false;
  let firstError: unknown;
  const worker = async () => {
    while (!limitHit && Date.now() < deadline) {
      const next = queue.shift();
      if (!next) return;
      try {
        const result = await api.inspect(`${SITE_URL}${next.path}`);
        await client
          .update(searchIndexPages)
          .set({
            verdict: result.verdict,
            coverageState: result.coverageState,
            googleCanonical: result.googleCanonical ?? null,
            lastCrawledAt: result.lastCrawlTime ? new Date(result.lastCrawlTime) : null,
            checkedAt: new Date(),
          })
          .where(eq(searchIndexPages.path, next.path));
        inspected++;
        failedInARow = 0;
      } catch (error) {
        firstError ??= error;
        failures.add(next.path);
        if (++failedInARow >= INSPECTION_FAILURE_LIMIT) limitHit = true;
      }
    }
  };
  // A transaction is one connection, which runs one statement at a time.
  const workers = client === db ? INSPECTION_CONCURRENCY : 1;
  await Promise.all(Array.from({ length: workers }, worker));
  const stuck = (await stalePaths(client)).filter((path) => failures.has(path) && !staleBefore.has(path));
  return { inspected, failed: failures.size, limitHit, stuck, firstError };
}

/**
 * A failed statement carries its parameters, which here are search queries. Only an error this code wrote keeps
 * its message; any other is reduced to its class and Postgres code before it can be logged, stored or reported.
 */
export function safeError(part: string, error: unknown) {
  if (error instanceof SearchConsoleError) return error;
  const name = error instanceof Error ? error.name : "unknown";
  const code = (error as { cause?: { code?: unknown } } | undefined)?.cause?.code;
  const message = `search console ${part} failed: ${name}${typeof code === "string" ? ` ${code}` : ""}`;
  // Marked, as its cause is left behind: an outage of the database is still known for one and grouped with the rest.
  return causedByOutage(error) ? Object.assign(new Error(message), { digest: OUTAGE_DIGEST }) : new Error(message);
}

const apiFromEnv = (deadline: number) =>
  env.GOOGLE_SEARCH_CONSOLE_KEY
    ? createSearchConsole(env.GOOGLE_SEARCH_CONSOLE_KEY, { deadline })
    : undefined;

/**
 * The 08:00 cron's Search Console import: search performance, sitemap status, then index coverage. A part that
 * fails is reported and the others still run. A few failed inspections are only counted: those pages stay at
 * the head of the queue. Without `GOOGLE_SEARCH_CONSOLE_KEY` it logs and skips.
 */
export async function importSearchConsole({
  sitemapPaths,
  api,
  now = new Date(),
  client = db as Client,
  deadline = Infinity,
}: {
  sitemapPaths: () => Promise<string[]>;
  api?: SearchConsole;
  now?: Date;
  client?: Client;
  deadline?: number;
}) {
  const stopAt = Math.min(deadline, Date.now() + SEARCH_IMPORT_BUDGET_MS);
  const search = api ?? apiFromEnv(stopAt);
  if (!search) {
    console.log("[search-console] GOOGLE_SEARCH_CONSOLE_KEY is not set: skipped");
    return { skipped: "no key" as const };
  }
  const report = (part: string, error: unknown) => {
    const safe = safeError(part, error);
    console.error("[search-console]", safe.message);
    reportJobError("search-console-import", safe);
  };
  const summary = { imported: 0, inspected: 0, failed: 0 };
  try {
    summary.imported = (await importSearchPerformance(search, { now, client, deadline: stopAt })).length;
  } catch (error) {
    report("performance import", error);
  }
  try {
    await importSitemapStatus(search, { now, client });
  } catch (error) {
    report("sitemap status", error);
  }
  try {
    const { inspected, failed, limitHit, stuck, firstError } = await inspectSitemapPages(
      search,
      await sitemapPaths(),
      { client, deadline: stopAt },
    );
    Object.assign(summary, { inspected, failed });
    if (limitHit || (failed > 0 && inspected === 0)) {
      report("URL inspection", firstError);
    } else if (failed > 0) {
      console.warn(`[search-console] ${failed} inspections failed: ${safeError("URL inspection", firstError).message}`);
    }
    if (stuck.length > 0) {
      const error = new Error(`search console URL inspection keeps failing for ${stuck.join(", ")}`);
      console.error("[search-console]", error.message);
      reportJobError("search-console-import", error);
    }
  } catch (error) {
    report("index coverage", error);
  }
  return summary;
}
