import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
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

/** The kinds of event. The `takes_*` flags tell the trigger which columns a kind requires; a column it does not take must be empty. */
export const eventKinds = pgTable("event_kinds", {
  key: text("key").primaryKey(),
  takesPuzzle: boolean("takes_puzzle").notNull(),
  takesUtm: boolean("takes_utm").notNull().default(false),
  takesVisitor: boolean("takes_visitor").notNull().default(false),
  takesPath: boolean("takes_path").notNull().default(false),
  takesReferrer: boolean("takes_referrer").notNull().default(false),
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
    path: text("path"),
    referrerHost: text("referrer_host"),
    standalone: boolean("standalone").notNull().default(false),
  },
  (table) => [
    check("events_country_check", sql`${table.country} ~ '^[A-Z]{2}$'`),
    check("events_path_check", sql`${table.path} ~ '^/[^?#]*$' and char_length(${table.path}) <= 150`),
    check(
      "events_referrer_host_check",
      sql`${table.referrerHost} ~ '^[^/?#[:space:]]+$' and char_length(${table.referrerHost}) <= 100`,
    ),
    index("events_occurred_at_idx").on(table.occurredAt),
    index("events_visitor_id_idx").on(table.visitorId),
    index("events_puzzle_id_occurred_at_idx").on(table.puzzleId, table.occurredAt),
  ],
);

/** One day's events by kind, type, tag, country, consent, sign-in and display mode. Raw rows are kept too; this is the quick path for whole days. */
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
    standalone: boolean("standalone").notNull().default(false),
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
        table.standalone,
      )
      .nullsNotDistinct(),
    check("daily_event_counts_events_check", sql`${table.events} > 0`),
  ],
);

/** The dimensions Vercel Web Analytics breaks page views down by on the Hobby plan. */
export const webDimensions = pgTable("web_dimensions", {
  key: text("key").primaryKey(),
  sort: smallint("sort").notNull(),
});

/** Site-wide page views and visitors for one day (the API's UTC bucket, stored once its London day is over too), imported from Vercel Web Analytics. */
export const webDailyTotals = pgTable(
  "web_daily_totals",
  {
    day: date("day", { mode: "string" }).primaryKey(),
    visitors: integer("visitors").notNull(),
    pageViews: integer("page_views").notNull(),
  },
  (table) => [
    check("web_daily_totals_visitors_check", sql`${table.visitors} >= 0`),
    check("web_daily_totals_page_views_check", sql`${table.pageViews} >= 0`),
  ],
);

/** A day's top 100 paths, the API's cap. */
export const webDailyPaths = pgTable(
  "web_daily_paths",
  {
    day: date("day", { mode: "string" })
      .notNull()
      .references(() => webDailyTotals.day, { onDelete: "cascade" }),
    path: text("path").notNull(),
    visitors: integer("visitors").notNull(),
    pageViews: integer("page_views").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.day, table.path] }),
    check("web_daily_paths_visitors_check", sql`${table.visitors} >= 0`),
    check("web_daily_paths_page_views_check", sql`${table.pageViews} >= 0`),
  ],
);

/** A day's top 100 values of one dimension, the API's cap. An empty value is a visit with none (direct, for a referrer). */
export const webDailyDimensionValues = pgTable(
  "web_daily_dimension_values",
  {
    dimensionKey: text("dimension_key")
      .notNull()
      .references(() => webDimensions.key),
    day: date("day", { mode: "string" })
      .notNull()
      .references(() => webDailyTotals.day, { onDelete: "cascade" }),
    value: text("value").notNull(),
    visitors: integer("visitors").notNull(),
    pageViews: integer("page_views").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.day, table.dimensionKey, table.value] }),
    check("web_daily_dimension_values_visitors_check", sql`${table.visitors} >= 0`),
    check("web_daily_dimension_values_page_views_check", sql`${table.pageViews} >= 0`),
  ],
);
