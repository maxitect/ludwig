import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { CRON_METRICS, CRON_OUTCOMES } from "../../config/cron";

export const cronOutcomeEnum = pgEnum("cron_outcome", CRON_OUTCOMES);
export const cronMetricEnum = pgEnum("cron_metric", CRON_METRICS);

export const cronJobs = pgTable("cron_jobs", {
  key: text("key").primaryKey(),
  sort: smallint("sort").notNull(),
});

/** One job's one run. Only production and local runs are recorded: a preview skips the crons. */
export const cronRuns = pgTable(
  "cron_runs",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    jobKey: text("job_key")
      .notNull()
      .references(() => cronJobs.key),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }).notNull(),
    outcome: cronOutcomeEnum("outcome").notNull(),
    error: text("error"),
  },
  (table) => [
    check("cron_runs_error_check", sql`(${table.outcome} = 'failed') = (${table.error} is not null)`),
    check("cron_runs_finished_check", sql`${table.finishedAt} >= ${table.startedAt}`),
    index("cron_runs_started_at_idx").on(table.startedAt),
    index("cron_runs_job_key_started_at_idx").on(table.jobKey, table.startedAt),
  ],
);

export const cronRunCounts = pgTable(
  "cron_run_counts",
  {
    runId: uuid("run_id")
      .notNull()
      .references(() => cronRuns.id, { onDelete: "cascade" }),
    metric: cronMetricEnum("metric").notNull(),
    value: integer("value").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.runId, table.metric] }),
    check("cron_run_counts_value_check", sql`${table.value} >= 0`),
  ],
);
