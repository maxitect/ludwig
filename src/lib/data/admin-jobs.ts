import "server-only";
import { ADMIN_RANGES, JOB_RUNS_LIMIT, type AdminRange } from "@/config/admin";
import { CRON_OVERDUE_HOURS } from "@/config/cron";
import { db } from "@/db";
import type { Client } from "@/lib/data/admin-window";
import { requireAdmin } from "@/lib/data/user";
import { addDays, londonDate, londonMidnight } from "@/utils/london-time";

const runColumns = {
  id: true,
  jobKey: true,
  startedAt: true,
  finishedAt: true,
  outcome: true,
  error: true,
} as const;
const withCounts = {
  counts: { columns: { metric: true, value: true }, orderBy: { metric: "asc" } },
} as const;

/** Each job's latest run, and whether the job has missed one (or has never run). */
export async function getAdminJobStatus(now = new Date(), client: Client = db) {
  await requireAdmin();
  const jobs = await client.query.cronJobs.findMany({
    columns: { key: true },
    orderBy: { sort: "asc" },
    with: {
      runs: {
        columns: runColumns,
        orderBy: { startedAt: "desc" },
        limit: 1,
        with: withCounts,
      },
    },
  });
  const overdueBefore = now.getTime() - CRON_OVERDUE_HOURS * 3_600_000;
  return jobs.map(({ key, runs: [latest] }) => ({
    key,
    latest,
    overdue: !latest || latest.startedAt.getTime() < overdueBefore,
  }));
}

/** The range's runs, newest first, up to `JOB_RUNS_LIMIT`. */
export async function getAdminJobRuns(
  range: AdminRange,
  now = new Date(),
  client: Client = db,
) {
  await requireAdmin();
  const { days } = ADMIN_RANGES.find(({ value }) => value === range)!;
  return client.query.cronRuns.findMany({
    columns: runColumns,
    where:
      days === null
        ? undefined
        : { startedAt: { gte: londonMidnight(addDays(londonDate(now), 1 - days)) } },
    orderBy: { startedAt: "desc" },
    limit: JOB_RUNS_LIMIT,
    with: withCounts,
  });
}
