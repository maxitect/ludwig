import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";

/**
 * Daily traffic archive (T199): copies complete days of Vercel Web Analytics page views and visitors, site-wide,
 * per path and per dimension (referrer, country, device, OS, browser, route), into `.private/traffic.sqlite` in the main checkout (git-excluded; the repo is public, so figures never
 * get committed). Fetches from the day after the last stored one (or 31 days back, the Hobby plan window, but never
 * before analytics was switched on) up to yesterday, and upserts, so re-runs and catch-ups never duplicate.
 *
 * Endpoint: GET /v1/query/web-analytics/visits/aggregate through `vercel api`, the one behind the Vercel MCP's
 * `aggregate_pageviews`. Days are the API's UTC buckets; only days complete in both UTC and Europe/London are stored.
 * Per-path and per-dimension rows are the top 100 values of each day (the API's `limit` cap). UTM and flag dimensions
 * need a paid plan.
 *
 * `pnpm traffic:archive` runs it. `pnpm traffic:install` writes the launchd agent to `.private/` and loads it.
 */
const PROJECT_ID = "prj_LjiTaW3OEqx9y01sCWPpXeBUM86I";
const TEAM_ID = "team_711GDPInJ7HPDPbaBtUXNPZh";
const LABEL = "com.ludwig.traffic-archive";
const WINDOW_DAYS = 31;
/** Web Analytics went live on this day; the API answers zero for earlier ones, which would read as no traffic. */
const FIRST_DAY = "2026-11-27";
const DIMENSIONS = ["referrerHostname", "country", "deviceType", "osName", "browserName", "route"] as const;
const DAY_MS = 86_400_000;

const responseSchema = z.object({
  data: z.array(
    z.object({
      visitors: z.number(),
      pageviews: z.number(),
      requestPath: z.string().optional(),
      referrerHostname: z.string().optional(),
      country: z.string().optional(),
      deviceType: z.string().optional(),
      osName: z.string().optional(),
      browserName: z.string().optional(),
      route: z.string().optional(),
    }),
  ),
});
const lastDaySchema = z.object({ day: z.string().nullable() });

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" }).trim();
const root = dirname(resolve(git("rev-parse", "--git-common-dir")));
const privateDir = join(root, ".private");
const dbPath = join(privateDir, "traffic.sqlite");

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const londonDay = (ms: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(ms);

function query(day: string, by: "day" | "requestPath" | (typeof DIMENSIONS)[number]) {
  const params = new URLSearchParams({
    projectId: PROJECT_ID,
    teamId: TEAM_ID,
    since: `${day}T00:00:00Z`,
    until: `${day}T${by === "day" ? "00" : "23"}:00:00Z`,
    by,
    environment: "production",
  });
  if (by !== "day") params.set("limit", "100");
  const run = () =>
    execFileSync(
      "vercel",
      ["api", `/v1/query/web-analytics/visits/aggregate?${params}`, "--raw"],
      { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] },
    );
  let out: string;
  for (let attempt = 1; ; attempt++) {
    try {
      out = run();
      break;
    } catch (error) {
      if (attempt === 3) throw error;
    }
  }
  return responseSchema.parse(JSON.parse(out)).data;
}

function archive() {
  mkdirSync(privateDir, { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    create table if not exists daily_total (
      day text primary key, visitors integer not null, pageviews integer not null
    );
    create table if not exists daily_path (
      day text not null, path text not null, visitors integer not null, pageviews integer not null,
      primary key (day, path)
    );
    create table if not exists daily_dimension (
      day text not null, dimension text not null, value text not null, visitors integer not null,
      pageviews integer not null, primary key (day, dimension, value)
    );
  `);

  const now = Date.now();
  const lastComplete = [londonDay(now - DAY_MS), isoDay(now - DAY_MS)].sort()[0];
  const last = lastDaySchema.parse(
    db.prepare("select max(day) as day from daily_dimension").get(),
  ).day;
  const windowStart = [isoDay(now - (WINDOW_DAYS - 1) * DAY_MS), FIRST_DAY].sort()[1];
  let day = last ? isoDay(Date.parse(last) + DAY_MS) : windowStart;
  if (day < windowStart) day = windowStart;

  const upsertTotal = db.prepare(
    `insert into daily_total (day, visitors, pageviews) values (?, ?, ?)
     on conflict (day) do update set visitors = excluded.visitors, pageviews = excluded.pageviews`,
  );
  const upsertPath = db.prepare(
    `insert into daily_path (day, path, visitors, pageviews) values (?, ?, ?, ?)
     on conflict (day, path) do update set visitors = excluded.visitors, pageviews = excluded.pageviews`,
  );

  const upsertDimension = db.prepare(
    `insert into daily_dimension (day, dimension, value, visitors, pageviews) values (?, ?, ?, ?, ?)
     on conflict (day, dimension, value) do update set visitors = excluded.visitors, pageviews = excluded.pageviews`,
  );

  let stored = 0;
  for (; day <= lastComplete; day = isoDay(Date.parse(day) + DAY_MS)) {
    const total = query(day, "day")[0];
    const paths = query(day, "requestPath");
    const dimensions = DIMENSIONS.map((by) => ({ by, rows: query(day, by) }));
    db.exec("begin");
    upsertTotal.run(day, total?.visitors ?? 0, total?.pageviews ?? 0);
    for (const p of paths) {
      if (p.requestPath !== undefined) {
        upsertPath.run(day, p.requestPath, p.visitors, p.pageviews);
      }
    }
    for (const { by, rows } of dimensions) {
      for (const row of rows) {
        const value = row[by];
        if (value !== undefined) upsertDimension.run(day, by, value, row.visitors, row.pageviews);
      }
    }
    db.exec("commit");
    stored++;
  }
  db.close();
  console.log(`traffic-archive: ${stored} day(s) stored, up to ${lastComplete}`);
}

function install() {
  mkdirSync(privateDir, { recursive: true });
  const plistPath = join(privateDir, `${LABEL}.plist`);
  const script = join(root, "scripts/dev/traffic-archive.mts");
  const logPath = join(privateDir, "traffic-archive.log");
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array><string>${process.execPath}</string><string>--no-warnings</string><string>${script}</string></array>
  <key>WorkingDirectory</key><string>${root}</string>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>${process.env.PATH ?? ""}</string><key>HOME</key><string>${process.env.HOME ?? ""}</string></dict>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>6</integer><key>Minute</key><integer>15</integer></dict>
  <key>StandardOutPath</key><string>${logPath}</string>
  <key>StandardErrorPath</key><string>${logPath}</string>
</dict>
</plist>
`;
  writeFileSync(plistPath, plist);
  const uid = execFileSync("id", ["-u"], { encoding: "utf8" }).trim();
  const domain = `gui/${uid}`;
  try {
    execFileSync("launchctl", ["bootout", `${domain}/${LABEL}`], {
      stdio: "ignore",
    });
  } catch {
    // not loaded yet
  }
  execFileSync("launchctl", ["bootstrap", domain, plistPath], {
    stdio: "inherit",
  });
  console.log(`loaded ${LABEL}; check: launchctl print ${domain}/${LABEL}`);
}

if (process.argv.includes("--install")) install();
else archive();
