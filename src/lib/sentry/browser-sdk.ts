import {
  BrowserClient,
  Scope,
  dedupeIntegration,
  defaultStackParser,
  eventFiltersIntegration,
  httpContextIntegration,
  linkedErrorsIntegration,
  makeFetchTransport,
} from "@sentry/browser";
import { sentryOptions } from "@/lib/sentry/options";

/**
 * A bare client rather than `init`, so only these parts are bundled: no global handlers, breadcrumbs or sessions.
 * `browser.ts` is the only way in, and nothing is stored in the browser.
 */
export function startBrowserSentry(dsn: string) {
  const client = new BrowserClient({
    ...sentryOptions,
    dsn,
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    integrations: [
      linkedErrorsIntegration(),
      dedupeIntegration(),
      eventFiltersIntegration(),
      httpContextIntegration(),
    ],
  });
  const scope = new Scope();
  scope.setClient(client);
  client.init();
  return (error: unknown) => scope.captureException(error);
}
