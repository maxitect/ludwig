import "server-only";
import { and, eq, inArray, isNotNull, isNull, lt, notExists, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { dailySubscribers, user, userSettings } from "@/db/schema";
import { londonMidnight, londonDate } from "@/utils/london-time";

const findByEmail = (email: string) =>
  db.query.dailySubscribers.findFirst({
    where: { email },
    columns: { id: true, confirmedAt: true },
  });

/**
 * Stores the address as pending unless it is already there, and says whether it is confirmed. A failed query is
 * rethrown without its cause, because the driver's error message carries the parameters and an address is never logged.
 */
export async function ensureDailySubscriber(email: string) {
  let row: Awaited<ReturnType<typeof findByEmail>>;
  try {
    await db.insert(dailySubscribers).values({ email }).onConflictDoNothing();
    row = await findByEmail(email);
  } catch {
    throw new Error("Daily email address could not be stored");
  }
  if (!row) throw new Error("Daily email address missing after insert");
  return { id: row.id, confirmed: row.confirmedAt !== null };
}

/** Whether the row was there. Confirming twice keeps the first time. A verified account's address is folded into it by a trigger. */
export async function confirmDailySubscriber(id: string) {
  const updated = await db
    .update(dailySubscribers)
    .set({ confirmedAt: sql`coalesce(${dailySubscribers.confirmedAt}, now())` })
    .where(eq(dailySubscribers.id, id))
    .returning({ id: dailySubscribers.id });
  return updated.length > 0;
}

/**
 * Stops the morning email for a row, and deletes it. An account may have taken the row over since the email was sent;
 * then it is that account's digest that stops. `email`, when given, must be the row's or the account's.
 */
export async function stopDailyEmail(id: string, email?: string) {
  await db.transaction(async (tx) => {
    await tx
      .delete(dailySubscribers)
      .where(and(eq(dailySubscribers.id, id), email ? eq(dailySubscribers.email, email) : undefined));
    await tx
      .update(userSettings)
      .set({ notifyDigest: false })
      .where(
        and(
          eq(userSettings.dailySubscriberId, id),
          email
            ? inArray(userSettings.userId, tx.select({ id: user.id }).from(user).where(eq(user.email, email)))
            : undefined,
        ),
      );
  });
}

export async function isConfirmedSubscriber(id: string) {
  const row = await db.query.dailySubscribers.findFirst({
    where: { id, confirmedAt: { isNotNull: true } },
    columns: { id: true },
  });
  return row !== undefined;
}

/**
 * Confirmed addresses not yet sent today's (London), the longest unsent first. An unconfirmed address is never
 * selected, nor one a verified account holds: the triggers fold those, but a confirm and a verify at the same moment
 * can miss each other, and that address must not get two emails.
 */
export async function selectDailySubscribersDue(now: Date) {
  return db
    .select({ id: dailySubscribers.id, email: dailySubscribers.email })
    .from(dailySubscribers)
    .where(
      and(
        isNotNull(dailySubscribers.confirmedAt),
        or(
          isNull(dailySubscribers.sentAt),
          lt(dailySubscribers.sentAt, londonMidnight(londonDate(now))),
        ),
        notExists(
          db
            .select({ id: user.id })
            .from(user)
            .where(and(eq(sql`lower(${user.email})`, dailySubscribers.email), user.emailVerified)),
        ),
      ),
    )
    .orderBy(sql`${dailySubscribers.sentAt} asc nulls first`, dailySubscribers.confirmedAt);
}

export async function markDailySubscriberSent(id: string, now: Date) {
  await db.update(dailySubscribers).set({ sentAt: now }).where(eq(dailySubscribers.id, id));
}

export async function deleteStaleUnconfirmedSubscribers(cutoff: Date) {
  const deleted = await db
    .delete(dailySubscribers)
    .where(and(isNull(dailySubscribers.confirmedAt), lt(dailySubscribers.createdAt, cutoff)))
    .returning({ id: dailySubscribers.id });
  return deleted.length;
}

/**
 * The morning email asked for on the sign-up form. It selects from `user`, so the stand-in id that sign-up returns for
 * an address already registered (so as not to reveal it) writes nothing.
 */
export async function chooseDigestAtSignUp(userId: string) {
  await db.execute(sql`
    insert into ${userSettings} (user_id, notify_digest)
    select ${user.id}, true from ${user} where ${user.id} = ${userId}
    on conflict (user_id) do update set notify_digest = true
  `);
}
