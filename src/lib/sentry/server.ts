import * as Sentry from "@sentry/nextjs";
import { env } from "@/env";
import { sentryOptions } from "@/lib/sentry/options";

/** Starts server-side error reporting. Without a DSN (everywhere but production) it does nothing. */
export function startSentry(dsn = env.NEXT_PUBLIC_SENTRY_DSN) {
  if (!dsn) return;
  Sentry.init({
    ...sentryOptions,
    dsn,
    enableOpenTelemetrySetup: false,
    integrations: [
      Sentry.onUncaughtExceptionIntegration(),
      Sentry.onUnhandledRejectionIntegration(),
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
      Sentry.eventFiltersIntegration(),
    ],
  });
}
