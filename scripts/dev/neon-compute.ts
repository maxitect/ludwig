/**
 * The month's Neon compute so far and the date the allowance runs out at the current rate (SPEC §7.7).
 *
 * pnpm tsx scripts/dev/neon-compute.ts [--allowance 100]
 */
import { pathToFileURL } from "node:url";
import { neon, NEON_PROJECT } from "./neon-api";
import { DAY_MS, projection } from "./neon-budget";

/** The Free plan's CU-hours a month. */
const FREE_ALLOWANCE = 100;
/** A fifth of the Free allowance spare in a 31-day month (T331). */
const DAILY_TARGET = 2.6;
const RECENT_DAYS = 7;

type Project = {
  project: {
    org_id: string;
    compute_time_seconds: number;
    consumption_period_start: string;
    consumption_period_end: string;
  };
};

type History = {
  projects: { periods: { consumption: { timeframe_start: string; metrics: { value: number }[] }[] }[] }[];
};

const day = (at: Date) => at.toISOString().slice(0, 10);
const hours = (seconds: number) => seconds / 3600;

/** The last whole UTC days' CU-hours. Neon gives a history on paid plans only, so null on Free. */
function recentDays(orgId: string, now: Date) {
  const today = new Date(`${day(now)}T00:00:00Z`);
  try {
    const history = neon<History>("/consumption_history/v2/projects", {
      org_id: orgId,
      project_ids: NEON_PROJECT,
      from: new Date(today.getTime() - RECENT_DAYS * DAY_MS).toISOString(),
      to: today.toISOString(),
      granularity: "daily",
      metrics: "compute_unit_seconds",
    });
    return history.projects
      .flatMap(({ periods }) => periods.flatMap(({ consumption }) => consumption))
      .map(({ timeframe_start, metrics }) => ({
        day: timeframe_start.slice(0, 10),
        used: hours(metrics.reduce((sum, { value }) => sum + value, 0)),
      }));
  } catch {
    return null;
  }
}

function main() {
  const flag = process.argv.indexOf("--allowance");
  const allowance = flag > 0 ? Number(process.argv[flag + 1]) : FREE_ALLOWANCE;
  const now = new Date();
  const { project } = neon<Project>(`/projects/${NEON_PROJECT}`);
  const used = hours(project.compute_time_seconds);
  const { perDay, runsOut } = projection({
    used,
    allowance,
    start: new Date(project.consumption_period_start),
    end: new Date(project.consumption_period_end),
    now,
  });

  console.log(`Period: ${day(new Date(project.consumption_period_start))} to ${day(new Date(project.consumption_period_end))}`);
  console.log(`Used so far: ${used.toFixed(2)} of ${allowance} CU-hours`);
  console.log(`Rate: ${perDay.toFixed(2)} CU-hours a day this period (target ${DAILY_TARGET})`);
  console.log(
    runsOut
      ? `Runs out: ${runsOut.toISOString().slice(0, 16).replace("T", " ")} UTC at this rate`
      : "Runs out: not before the period ends, at this rate",
  );
  const days = recentDays(project.org_id, now);
  if (!days?.length) return console.log("Daily history: none (Neon gives it on paid plans only)");
  console.log("Daily history (whole UTC days):");
  for (const each of days) console.log(`  ${each.day}  ${each.used.toFixed(2)}`);
  console.log(`  average ${(days.reduce((sum, each) => sum + each.used, 0) / days.length).toFixed(2)} over ${days.length}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
