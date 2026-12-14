import "server-only";
import { sql } from "drizzle-orm";
import {
  CRON_ERROR_MAX_LENGTH,
  CRON_JOBS,
  CRON_METRICS,
  type CronJobKey,
  type CronMetric,
} from "@/config/cron";
import { db } from "@/db";
import { cronJobs, cronRunCounts, cronRuns } from "@/db/schema";
import { jobErrors, reportJobError } from "@/lib/sentry/report";
import { redact } from "@/utils/redact";

type Client = Pick<typeof db, "insert" | "transaction">;

export async function upsertCronJobs(client: Pick<typeof db, "insert"> = db) {
  await client
    .insert(cronJobs)
    .values(CRON_JOBS.map(({ key }, index) => ({ key, sort: index + 1 })))
    .onConflictDoUpdate({ target: cronJobs.key, set: { sort: sql`excluded.sort` } });
}

/** A query error's own message is the statement; its cause says what went wrong, so that goes first. */
function errorText(error: unknown) {
  if (!(error instanceof Error)) return String(error);
  const cause = error.cause instanceof Error ? `${error.cause.message}. ` : "";
  return `${cause}${error.message}`;
}

const isMetric = (name: string): name is CronMetric =>
  (CRON_METRICS as readonly string[]).includes(name);

/** Writes a run and its counts. A failure to write is reported and swallowed, so it never fails the job. */
async function recordCronRun(
  run: {
    jobKey: CronJobKey;
    startedAt: Date;
    result?: object;
    errors: unknown[];
  },
  client: Client,
) {
  const { jobKey, startedAt, result = {}, errors } = run;
  const failed = errors.length > 0;
  const skipped = "skipped" in result && typeof result.skipped === "string";
  try {
    await client.transaction(async (tx) => {
      const [{ id }] = await tx
        .insert(cronRuns)
        .values({
          jobKey,
          startedAt,
          finishedAt: new Date(),
          outcome: failed ? "failed" : skipped ? "skipped" : "succeeded",
          error: failed ? redact(errorText(errors[0])).slice(0, CRON_ERROR_MAX_LENGTH) : null,
        })
        .returning({ id: cronRuns.id });
      const counts = Object.entries(result).flatMap(([metric, value]) =>
        isMetric(metric) && typeof value === "number" ? [{ runId: id, metric, value }] : [],
      );
      if (counts.length > 0) await tx.insert(cronRunCounts).values(counts);
    });
  } catch (error) {
    console.error("[cron] run not recorded", jobKey, error);
    reportJobError(jobKey, error);
  }
}

/** Runs one job and records how it went. The job's result or error passes through unchanged. */
export async function runCronJob<T extends object>(
  jobKey: CronJobKey,
  job: () => Promise<T>,
  client: Client = db,
) {
  const startedAt = new Date();
  const errors: unknown[] = [];
  try {
    const result = await jobErrors.run(errors, job);
    await recordCronRun({ jobKey, startedAt, result, errors }, client);
    return result;
  } catch (error) {
    await recordCronRun({ jobKey, startedAt, errors: [error, ...errors] }, client);
    throw error;
  }
}
