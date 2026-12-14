CREATE TYPE "cron_metric" AS ENUM('eligible', 'sent', 'failed', 'deleted', 'due', 'posted', 'skipped', 'imported', 'visitorsDeleted', 'recordsDeleted', 'sessionsDeleted', 'verificationsDeleted', 'countersDeleted', 'cronRunsDeleted');--> statement-breakpoint
CREATE TYPE "cron_outcome" AS ENUM('succeeded', 'failed', 'skipped');--> statement-breakpoint
CREATE TABLE "cron_jobs" (
	"key" text PRIMARY KEY,
	"sort" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cron_run_counts" (
	"run_id" uuid,
	"metric" "cron_metric",
	"value" integer NOT NULL,
	CONSTRAINT "cron_run_counts_pkey" PRIMARY KEY("run_id","metric"),
	CONSTRAINT "cron_run_counts_value_check" CHECK ("value" >= 0)
);
--> statement-breakpoint
CREATE TABLE "cron_runs" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"job_key" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone NOT NULL,
	"outcome" "cron_outcome" NOT NULL,
	"error" text,
	CONSTRAINT "cron_runs_error_check" CHECK (("outcome" = 'failed') = ("error" is not null)),
	CONSTRAINT "cron_runs_finished_check" CHECK ("finished_at" >= "started_at")
);
--> statement-breakpoint
CREATE INDEX "cron_runs_started_at_idx" ON "cron_runs" ("started_at");--> statement-breakpoint
CREATE INDEX "cron_runs_job_key_started_at_idx" ON "cron_runs" ("job_key","started_at");--> statement-breakpoint
ALTER TABLE "cron_run_counts" ADD CONSTRAINT "cron_run_counts_run_id_cron_runs_id_fkey" FOREIGN KEY ("run_id") REFERENCES "cron_runs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "cron_runs" ADD CONSTRAINT "cron_runs_job_key_cron_jobs_key_fkey" FOREIGN KEY ("job_key") REFERENCES "cron_jobs"("key");