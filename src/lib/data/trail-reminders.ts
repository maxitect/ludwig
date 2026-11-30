import "server-only";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { trailReminders } from "@/db/schema";

const findByEmail = (email: string) =>
  db.query.trailReminders.findFirst({
    where: { email },
    columns: { id: true, confirmedAt: true },
  });

/**
 * Stores the address as pending unless it is already there, and says whether it is confirmed. A failed query is
 * rethrown without its cause, because the driver's error message carries the parameters and an address is never logged.
 */
export async function ensureTrailReminder(email: string) {
  let row: Awaited<ReturnType<typeof findByEmail>>;
  try {
    await db.insert(trailReminders).values({ email }).onConflictDoNothing();
    row = await findByEmail(email);
  } catch {
    throw new Error("Trail reminder could not be stored");
  }
  if (!row) throw new Error("Trail reminder missing after insert");
  return { id: row.id, confirmed: row.confirmedAt !== null };
}

/** Whether the row exists. Confirming twice keeps the first time. */
export async function confirmTrailReminder(id: string) {
  const updated = await db
    .update(trailReminders)
    .set({ confirmedAt: sql`coalesce(${trailReminders.confirmedAt}, now())` })
    .where(eq(trailReminders.id, id))
    .returning({ id: trailReminders.id });
  return updated.length > 0;
}

export async function deleteTrailReminder(id: string) {
  await db.delete(trailReminders).where(eq(trailReminders.id, id));
}

export async function selectTrailRemindersDue() {
  return db.query.trailReminders.findMany({
    where: { confirmedAt: { isNotNull: true }, remindedAt: { isNull: true } },
    columns: { id: true, email: true },
  });
}

export async function markTrailReminded(id: string, now: Date) {
  await db
    .update(trailReminders)
    .set({ remindedAt: now })
    .where(and(eq(trailReminders.id, id), isNull(trailReminders.remindedAt)));
}

export async function deleteAllTrailReminders() {
  const deleted = await db
    .delete(trailReminders)
    .returning({ id: trailReminders.id });
  return deleted.length;
}

export async function deleteStaleUnconfirmedTrailReminders(cutoff: Date) {
  const deleted = await db
    .delete(trailReminders)
    .where(
      and(
        lt(trailReminders.createdAt, cutoff),
        isNull(trailReminders.confirmedAt),
      ),
    )
    .returning({ id: trailReminders.id });
  return deleted.length;
}
