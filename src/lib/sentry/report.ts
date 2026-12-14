import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import * as Sentry from "@sentry/nextjs";
import type { CronJobKey } from "@/config/cron";

/** The errors a running cron job has reported, so its run row says it failed even when the job caught them. */
export const jobErrors = new AsyncLocalStorage<unknown[]>();

/** Sends a caught error to Sentry, tagged with its job. The caller still logs it. */
export function reportJobError(job: CronJobKey, error: unknown) {
  jobErrors.getStore()?.push(error);
  Sentry.captureException(error, { tags: { job } });
}

/** A serverless function is frozen once it responds, so a route waits for its events to leave. */
export const flushErrors = () => Sentry.flush(2000);
