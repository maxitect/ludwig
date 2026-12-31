import "server-only";
import * as Sentry from "@sentry/nextjs";
import { APIError } from "better-auth/api";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { isOutage } from "@/utils/outage";

/** The error a trivial query fails with when the database is out of reach, or null when it answers. */
export async function probeDatabase() {
  return db.execute(sql`select 1`).then(
    () => null,
    (error: unknown) => (isOutage(error) ? error : null),
  );
}

/**
 * The outage behind `error`, or null. Better Auth throws an `APIError` without the database's error inside it
 * ("Failed to get session"), so for one of those the database is asked again.
 */
export async function findOutage(error: unknown) {
  if (isOutage(error)) return error;
  return error instanceof APIError ? probeDatabase() : null;
}

/** Runs `run`; an outage gives `down` instead, still reported. Any other failure, a `redirect` included, is thrown on. */
export async function unlessDatabaseDown<T, D>(run: () => Promise<T>, down: D): Promise<T | D> {
  try {
    return await run();
  } catch (error) {
    const outage = await findOutage(error);
    if (!outage) throw error;
    console.warn("Database unavailable: a request was answered without it.");
    Sentry.captureException(outage);
    await Sentry.flush(2000);
    return down;
  }
}
