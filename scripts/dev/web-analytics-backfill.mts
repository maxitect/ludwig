import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { z } from "zod";
import {
  VERCEL_PROJECT_ID,
  VERCEL_TEAM_ID,
  WEB_ANALYTICS_FIRST_DAY,
  WEB_ANALYTICS_ROW_LIMIT,
  WEB_ANALYTICS_WINDOW_DAYS,
  WEB_DIMENSIONS,
} from "../../src/config/analytics";
import { relations } from "../../src/db/relations";
import {
  fetchWebDay,
  lastCompleteWebDay,
  storeWebDay,
  upsertWebDimensions,
  type WebDay,
} from "../../src/lib/data/web-analytics";
import type { WebBy, WebRow } from "../../src/lib/vercel-analytics";
import { addDays } from "../../src/utils/london-time";
import { verifyFullSsl } from "../../src/utils/verify-full-ssl";

/**
 * One-off backfill of the stored Web Analytics history (T264): every day in the local archive
 * (`.private/traffic.sqlite` in the main checkout) plus the API's last 31 days through the `vercel` CLI's own login,
 * written, deduplicated by day, into the database named by `--database-url`. There is no default target: a
 * run without it stops. Days from the API replace the same days from the archive, and a re-run changes nothing.
 *
 *   pnpm web:backfill --database-url postgres://ludwig:ludwig@localhost:5432/ludwig_t264
 */
function argument(name: string) {
  const at = process.argv.indexOf(name);
  return at === -1 ? undefined : process.argv[at + 1];
}

const databaseUrl = argument("--database-url");
if (!databaseUrl) {
  console.error("web-analytics-backfill: pass the target with --database-url <connection string>. There is no default.");
  process.exit(1);
}

const root = dirname(resolve(execFileSync("git", ["rev-parse", "--git-common-dir"], { encoding: "utf8" }).trim()));
const archivePath = argument("--archive") ?? join(root, ".private", "traffic.sqlite");

const archiveRow = z.object({ visitors: z.number(), pageviews: z.number() });
const pathRow = archiveRow.extend({ path: z.string() });
const dimensionRow = archiveRow.extend({ dimension: z.string(), value: z.string() });
const totalRow = archiveRow.extend({ day: z.string() });

function archiveDays(): WebDay[] {
  if (!existsSync(archivePath)) {
    console.error(`web-analytics-backfill: no archive at ${archivePath}`);
    process.exit(1);
  }
  const sqlite = new DatabaseSync(archivePath);
  const all = (query: string) => (sqlite.prepare(query) as unknown as { all(): unknown[] }).all();
  const totals = z.array(totalRow).parse(all("select day, visitors, pageviews from daily_total order by day"));
  const paths = z.array(pathRow.extend({ day: z.string() })).parse(all("select day, path, visitors, pageviews from daily_path"));
  const dimensions = z.array(dimensionRow.extend({ day: z.string() })).parse(all("select day, dimension, value, visitors, pageviews from daily_dimension"));
  sqlite.close();
  return totals.map(({ day, visitors, pageviews }) => ({
    day,
    total: { visitors, pageviews },
    paths: paths
      .filter((row) => row.day === day)
      .map((row): WebRow => ({ requestPath: row.path, visitors: row.visitors, pageviews: row.pageviews })),
    dimensions: Object.fromEntries(
      WEB_DIMENSIONS.map((by) => [
        by,
        dimensions
          .filter((row) => row.day === day && row.dimension === by)
          .map((row): WebRow => ({ [by]: row.value, visitors: row.visitors, pageviews: row.pageviews })),
      ]),
    ) as WebDay["dimensions"],
  }));
}

const responseSchema = z.object({ data: z.array(z.object({ visitors: z.number(), pageviews: z.number() }).loose()) });

function vercelRows(day: string, by: WebBy): WebRow[] {
  const params = new URLSearchParams({
    projectId: VERCEL_PROJECT_ID,
    teamId: VERCEL_TEAM_ID,
    since: `${day}T00:00:00Z`,
    until: `${day}T${by === "day" ? "00" : "23"}:00:00Z`,
    by,
    environment: "production",
  });
  if (by !== "day") params.set("limit", String(WEB_ANALYTICS_ROW_LIMIT));
  for (let attempt = 1; ; attempt++) {
    try {
      const out = execFileSync("vercel", ["api", `/v1/query/web-analytics/visits/aggregate?${params}`, "--raw"], {
        cwd: root,
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
      return responseSchema.parse(JSON.parse(out)).data as WebRow[];
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
}

const pool = new Pool({ connectionString: verifyFullSsl(databaseUrl) });
const target = drizzle({ client: pool, relations });

async function main() {
  const now = new Date();
  const last = lastCompleteWebDay(now);
  const apiFrom = [addDays(last, 1 - WEB_ANALYTICS_WINDOW_DAYS), WEB_ANALYTICS_FIRST_DAY].sort()[1];
  const byDay = new Map(archiveDays().map((day) => [day.day, day]));
  const fromArchive = byDay.size;
  for (let day = apiFrom; day <= last; day = addDays(day, 1)) {
    byDay.set(day, await fetchWebDay(async (d, by) => vercelRows(d, by), day));
  }
  const days = [...byDay.values()].filter(({ day }) => day <= last).sort((a, b) => a.day.localeCompare(b.day));
  await upsertWebDimensions(target);
  for (const day of days) await storeWebDay(day, target);
  const host = new URL(databaseUrl!).host;
  console.log(
    `web-analytics-backfill: ${days.length} day(s), ${days[0]?.day} to ${days.at(-1)?.day} ` +
      `(${fromArchive} from the archive, API window from ${apiFrom}) into ${host}`,
  );
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
