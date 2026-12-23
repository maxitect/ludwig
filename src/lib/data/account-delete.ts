import "server-only";
import { eq, like, or } from "drizzle-orm";
import { db } from "@/db";
import {
  dailySubscribers,
  rateLimit,
  trailReminders,
  user as userTable,
  verification,
} from "@/db/schema";
import { ACCOUNT_LIMIT_PREFIX } from "@/config/account";

type Erased = Pick<typeof userTable.$inferSelect, "id" | "email">;

/** Deletes what is kept for an address rather than an account: the trail reminder and the morning email. */
export async function deleteAddressRows(email: string, client: Pick<typeof db, "delete"> = db) {
  const address = email.toLowerCase();
  const reminders = await client
    .delete(trailReminders)
    .where(eq(trailReminders.email, address))
    .returning({ id: trailReminders.id });
  const morning = await client
    .delete(dailySubscribers)
    .where(eq(dailySubscribers.email, address))
    .returning({ id: dailySubscribers.id });
  return reminders.length + morning.length;
}

/**
 * Erases an account in one transaction. Every table that references `user` cascades from the user row, so deleting it
 * removes the sessions, credentials, settings, attempts (and their hints and saved state), favourites, visits and admin
 * row. The rows keyed by the address or by the account instead of by an FK go in the same transaction: the
 * trail reminder, a morning-email address, verification tokens and the account's limiter counters. Better Auth's own delete then finds nothing
 * left to remove.
 */
export async function deleteAccountData({ id, email }: Erased) {
  await db.transaction(async (tx) => {
    await deleteAddressRows(email, tx);
    await tx
      .delete(verification)
      .where(or(eq(verification.value, id), eq(verification.identifier, email)));
    await tx
      .delete(rateLimit)
      .where(like(rateLimit.key, `${ACCOUNT_LIMIT_PREFIX}%:${id}`));
    await tx.delete(userTable).where(eq(userTable.id, id));
  });
}
