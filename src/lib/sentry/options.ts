import type { ErrorEvent } from "@sentry/nextjs";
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

/**
 * The browser's reader of a streamed server response reports "Connection closed." when the player leaves while it is still arriving.
 * Only that message from that client's frame is dropped, so a server-side or database "Connection closed" still reports.
 */
export function isStreamAbandoned({ exception }: ErrorEvent) {
  const values = exception?.values;
  if (values?.length !== 1) return false;
  const [{ value, stacktrace }] = values;
  return (
    value === "Connection closed." &&
    !!stacktrace?.frames?.some((frame) =>
      /react-server-dom-[a-z]+-client\.browser/.test(frame.filename ?? ""),
    )
  );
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
  beforeSend: (event: ErrorEvent) => (isStreamAbandoned(event) ? null : scrubEvent(event)),
};
