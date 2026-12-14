import {
  AdminTable,
  RangeNav,
  Read,
  formatStamp,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import { JOB_RUNS_LIMIT, type AdminRange } from "@/config/admin";
import { CRON_JOBS, CRON_METRIC_LABELS, type CronMetric } from "@/config/cron";
import { getAdminJobRuns, getAdminJobStatus } from "@/lib/data/admin-jobs";

type Run = Awaited<ReturnType<typeof getAdminJobRuns>>[number];

const jobName = (key: string) => {
  const job = CRON_JOBS.find((candidate) => candidate.key === key);
  return job ? `${job.label} (${job.route})` : key;
};

const counts = (run: Run) =>
  run.counts
    .map(({ metric, value }: { metric: CronMetric; value: number }) => `${value} ${CRON_METRIC_LABELS[metric]}`)
    .join(" · ") || "–";

function Flag({ children }: { children: React.ReactNode }) {
  return (
    <span className="border-2 border-destructive px-1 font-display font-bold tracking-[0.04em] whitespace-nowrap uppercase">
      {children}
    </span>
  );
}

function Outcome({ run }: { run: Run }) {
  return run.outcome === "failed" ? <Flag>Failed</Flag> : <>{run.outcome}</>;
}

const problem = (run: Run) =>
  run.error ? <span className="block min-w-64 max-w-prose break-words">{run.error}</span> : "–";

export async function Jobs({ range }: { range: AdminRange }) {
  const [status, runs] = await Promise.all([
    settle("Latest run of each job", getAdminJobStatus()),
    settle("Run history", getAdminJobRuns(range)),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">Jobs, {rangeLabel(range)}</h2>
      <Read read={status}>
        {(jobs) => (
          <AdminTable
            caption="Latest runs"
            head={["Job", "Status", "Last run", "Counts", "Error"]}
            rows={jobs.map(({ key, latest, overdue }) => ({
              key,
              cells: [
                jobName(key),
                <span key="status" className="flex flex-wrap items-center gap-2">
                  {latest && <Outcome run={latest} />}
                  {overdue && <Flag>{latest ? "Overdue" : "Never run"}</Flag>}
                </span>,
                formatStamp(latest?.startedAt.toISOString() ?? null),
                latest ? counts(latest) : "–",
                latest ? problem(latest) : "–",
              ],
            }))}
          />
        )}
      </Read>
      <RangeNav days={range} path="/admin/jobs" />
      <Read read={runs}>
        {(rows) => (
          <AdminTable
            caption={
              rows.length === JOB_RUNS_LIMIT
                ? `Run history, latest ${JOB_RUNS_LIMIT}`
                : "Run history"
            }
            empty="No runs in this range."
            head={["Started", "Job", "Outcome", "Seconds", "Counts", "Error"]}
            rows={rows.map((run) => ({
              key: run.id,
              cells: [
                formatStamp(run.startedAt.toISOString()),
                jobName(run.jobKey),
                <Outcome key="outcome" run={run} />,
                ((run.finishedAt.getTime() - run.startedAt.getTime()) / 1000).toFixed(1),
                counts(run),
                problem(run),
              ],
            }))}
          />
        )}
      </Read>
    </div>
  );
}
