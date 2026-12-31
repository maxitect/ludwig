/** The digest the server gives an error caused by the database being unreachable: in production the browser gets no more of it. */
export const OUTAGE_DIGEST = "DATABASE_UNAVAILABLE";

/** Quota exceeded (53000), connection exceptions (class 08) and a server shutting down or not yet up (57P01 to 57P03). */
const SQLSTATE = /^(53000|08[0-9A-Z]{3}|57P0[1-3])$/;
const NETWORK_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  "ENETUNREACH",
]);
/** `pg` gives these no code. */
const PG_MESSAGE = /^(Connection terminated|timeout expired|timeout exceeded when trying to connect|Client has encountered a connection error)/;
const MAX_DEPTH = 6;

/**
 * Whether the database could not be reached, looking down the `cause` chain that Drizzle and Better Auth wrap the
 * driver's error in. A `fetch` to another service that fails or is cut off (always a `TypeError`), and a visitor who
 * leaves mid-request (Node's "aborted"), carry the same socket codes and are not outages.
 */
export function causedByOutage(error: unknown, depth = 0): boolean {
  if (typeof error !== "object" || error === null || depth > MAX_DEPTH) return false;
  const { code, message, cause, errors } = error as {
    code?: unknown;
    message?: unknown;
    cause?: unknown;
    errors?: unknown;
  };
  if (error instanceof TypeError || message === "aborted") return false;
  if (typeof code === "string" && (SQLSTATE.test(code) || NETWORK_CODES.has(code))) return true;
  if (typeof message === "string" && PG_MESSAGE.test(message)) return true;
  if (Array.isArray(errors) && errors.some((each) => causedByOutage(each, depth + 1))) return true;
  return causedByOutage(cause, depth + 1);
}

/** `causedByOutage`, or already marked so: an error that crossed `use cache` or reached the browser keeps only its digest. */
export function isOutage(error: unknown): boolean {
  return (
    (typeof error === "object" && error !== null && "digest" in error && error.digest === OUTAGE_DIGEST) ||
    causedByOutage(error)
  );
}
