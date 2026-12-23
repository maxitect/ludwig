/** Every job the two cron routes run, in the order of `cron_jobs.sort`. */
export const CRON_JOBS = [
  { key: "daily-digest", label: "Daily digest", route: "08:00" },
  { key: "daily-email", label: "Morning email without an account", route: "08:00" },
  { key: "trail-reminder", label: "Trail reminder", route: "08:00" },
  { key: "trail-posts-morning", label: "Trail posts, morning", route: "08:00" },
  { key: "analytics-retention", label: "Analytics rollup and retention", route: "08:00" },
  { key: "account-retention", label: "Account retention", route: "08:00" },
  { key: "web-analytics-import", label: "Web Analytics import", route: "08:00" },
  { key: "search-console-import", label: "Search Console import", route: "08:00" },
  { key: "streak-nudge", label: "Streak nudge", route: "17:00" },
  { key: "trail-posts-evening", label: "Trail posts, evening", route: "17:00" },
] as const;

export type CronJobKey = (typeof CRON_JOBS)[number]["key"];

export const CRON_OUTCOMES = ["succeeded", "failed", "skipped"] as const;

/** The numeric fields of the jobs' summaries, under the names the jobs return them by. */
export const CRON_METRIC_LABELS = {
  eligible: "eligible",
  sent: "sent",
  failed: "failed",
  deleted: "deleted",
  due: "due",
  posted: "posted",
  skipped: "skipped",
  imported: "days imported",
  visitorsDeleted: "visitors deleted",
  recordsDeleted: "consent records deleted",
  sessionsDeleted: "sessions deleted",
  verificationsDeleted: "links deleted",
  countersDeleted: "counters deleted",
  cronRunsDeleted: "old runs deleted",
  feedbackDeleted: "old feedback deleted",
  inspected: "pages inspected",
} as const;

export type CronMetric = keyof typeof CRON_METRIC_LABELS;
export const CRON_METRICS = Object.keys(CRON_METRIC_LABELS) as [CronMetric, ...CronMetric[]];

/** Both crons are daily: a job whose latest run is older than this has missed one. */
export const CRON_OVERDUE_HOURS = 26;
export const CRON_RUN_RETENTION_DAYS = 400;
export const CRON_ERROR_MAX_LENGTH = 500;
