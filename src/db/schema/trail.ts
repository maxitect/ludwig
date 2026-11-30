import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** An address that asked for one email when the trail's first clue opens. It is not an account and has no FK to one. */
export const trailReminders = pgTable(
  "trail_reminders",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    email: text("email").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "trail_reminders_email_lower",
      sql`${table.email} = lower(${table.email})`,
    ),
    check(
      "trail_reminders_reminded_after_confirmed",
      sql`${table.remindedAt} is null or ${table.confirmedAt} is not null`,
    ),
  ],
);
