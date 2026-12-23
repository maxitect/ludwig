import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * An address that asked for the morning's dailies without an account. It has no FK to one: a verified account with
 * the same address takes the choice over and the row goes (`trg_fold_daily_subscriber_on_user`, `_on_confirm`).
 */
export const dailySubscribers = pgTable(
  "daily_subscribers",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    email: text("email").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (table) => [
    check("daily_subscribers_email_lower", sql`${table.email} = lower(${table.email})`),
    check(
      "daily_subscribers_sent_after_confirmed",
      sql`${table.sentAt} is null or ${table.confirmedAt} is not null`,
    ),
  ],
);
