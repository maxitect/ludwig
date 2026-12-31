import type { ErrorEvent, EventHint } from "@sentry/nextjs";
import { isOutage } from "@/utils/outage";
import { redact } from "@/utils/redact";

const redactValues = (record: Record<string, unknown> | undefined) =>
  record &&
  (JSON.parse(JSON.stringify(record), (key, value) =>
    /answer|password|token|email|cookie|authorization/i.test(key)
      ? "[redacted]"
      : typeof value === "string"
        ? redact(value)
        : value,
  ) as Record<string, unknown>);

const userAgentOf = (headers: Record<string, string> | undefined) => {
  const [, value] =
    Object.entries(headers ?? {}).find(([name]) => name.toLowerCase() === "user-agent") ?? [];
  return value ? { "User-Agent": value } : undefined;
};

/**
 * Keeps what says what broke and where, and drops the rest. The request keeps its method, path and browser only, so bodies (which
 * carry answers), headers and cookies never leave; user, breadcrumbs, extras and server name go whole.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const { request, exception, message, logentry, contexts, transaction } = event;
  return {
    ...event,
    user: undefined,
    breadcrumbs: undefined,
    extra: undefined,
    server_name: undefined,
    request: request && {
      method: request.method,
      url: request.url && redact(request.url),
      headers: userAgentOf(request.headers),
    },
    message: message && redact(message),
    logentry: logentry?.message ? { message: redact(logentry.message) } : undefined,
    transaction: transaction && redact(transaction),
    contexts: redactValues(contexts) as ErrorEvent["contexts"],
    exception: exception && {
      values: exception.values?.map((value) => ({
        ...value,
        value: value.value && redact(value.value),
        stacktrace: value.stacktrace && {
          frames: value.stacktrace.frames?.map((frame) => ({ ...frame, vars: undefined })),
        },
      })),
    },
  };
}

/** Every query fails in an outage, so they all group as one issue: the first is reported, and emails the owner, as any new one does. */
export function beforeSend(event: ErrorEvent, hint?: EventHint): ErrorEvent {
  const scrubbed = scrubEvent(event);
  return isOutage(hint?.originalException) ? { ...scrubbed, fingerprint: ["database-unavailable"] } : scrubbed;
}

/** Errors only: no traces, replays or sessions, and nothing about who was there. */
export const sentryOptions = {
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { allow: ["user-agent"] },
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
  sendClientReports: false,
  defaultIntegrations: false as const,
  beforeSend,
};
