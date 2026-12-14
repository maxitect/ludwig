const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
let sdk: Promise<(error: unknown) => void> | undefined;

/** Loads the SDK on the first error, so a page that has none pays nothing for it. */
export function reportBrowserError(error: unknown) {
  if (!dsn) return;
  sdk ??= import("@/lib/sentry/browser-sdk").then(({ startBrowserSentry }) =>
    startBrowserSentry(dsn),
  );
  sdk.then((capture) => capture(error)).catch(() => {});
}
