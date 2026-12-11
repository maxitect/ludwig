import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { DEVICE_TYPES } from "../../config/analytics";
import { puzzles, puzzleTypes } from "./core";

export const deviceTypeEnum = pgEnum("device_type", DEVICE_TYPES);
export const consentDecisionEnum = pgEnum("consent_decision", [
  "granted",
  "withdrawn",
]);

/** The kinds of play event. `takes_puzzle` tells the trigger which columns a kind fills. */
export const eventKinds = pgTable("event_kinds", {
  key: text("key").primaryKey(),
  takesPuzzle: boolean("takes_puzzle").notNull(),
  sort: smallint("sort").notNull(),
});

/** A browser that accepted the cookie. It is not an account and has no FK to one. */
export const visitors = pgTable("visitors", {
  id: uuid("id").primaryKey(),
  consentedAt: timestamp("consented_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Proof of consent. It has no FK to `visitors`, so a withdrawal can delete the visitor and keep the record. */
export const consentRecords = pgTable(
  "consent_records",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    visitorId: uuid("visitor_id").notNull(),
    noticeVersion: smallint("notice_version").notNull(),
    decision: consentDecisionEnum("decision").notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("consent_records_visitor_id_idx").on(table.visitorId),
    index("consent_records_recorded_at_idx").on(table.recordedAt),
  ],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id")
      .default(sql`pg_catalog.gen_random_uuid()`)
      .primaryKey(),
    kindKey: text("kind_key")
      .notNull()
      .references(() => eventKinds.key),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    puzzleId: uuid("puzzle_id").references(() => puzzles.id, {
      onDelete: "cascade",
    }),
    visitorId: uuid("visitor_id").references(() => visitors.id, {
      onDelete: "set null",
    }),
    signedIn: boolean("signed_in").notNull(),
    country: text("country"),
    deviceType: deviceTypeEnum("device_type").notNull(),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
  },
  (table) => [
    check("events_country_check", sql`${table.country} ~ '^[A-Z]{2}$'`),
    index("events_occurred_at_idx").on(table.occurredAt),
    index("events_visitor_id_idx").on(table.visitorId),
  ],
);

/** One day's events by kind, type, tag, country and consent. Raw rows go after 90 days; these stay. */
export const dailyEventCounts = pgTable(
  "daily_event_counts",
  {
    day: date("day", { mode: "string" }).notNull(),
    kindKey: text("kind_key")
      .notNull()
      .references(() => eventKinds.key),
    typeKey: text("type_key").references(() => puzzleTypes.key),
    utmSource: text("utm_source"),
    country: text("country"),
    consented: boolean("consented").notNull(),
    signedIn: boolean("signed_in").notNull(),
    events: integer("events").notNull(),
  },
  (table) => [
    unique("daily_event_counts_group_unique")
      .on(
        table.day,
        table.kindKey,
        table.typeKey,
        table.utmSource,
        table.country,
        table.consented,
        table.signedIn,
      )
      .nullsNotDistinct(),
    check("daily_event_counts_events_check", sql`${table.events} > 0`),
  ],
);
