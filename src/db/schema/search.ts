import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { INDEX_VERDICTS, SEARCH_DIMENSIONS } from "../../config/search-console";

export const searchDimensionEnum = pgEnum("search_dimension", SEARCH_DIMENSIONS);
export const indexVerdictEnum = pgEnum("index_verdict", INDEX_VERDICTS);

/** Google's figures for one row, as returned. Click-through rate is clicks over impressions, so it is not stored. */
const figures = {
  clicks: integer("clicks").notNull(),
  impressions: integer("impressions").notNull(),
  position: doublePrecision("position").notNull(),
};

/** The whole property's figures for one day in Pacific Time, Google's day, from a query with no dimensions. */
export const searchDailyTotals = pgTable(
  "search_daily_totals",
  {
    day: date("day", { mode: "string" }).primaryKey(),
    ...figures,
  },
  (table) => [
    check("search_daily_totals_clicks_check", sql`${table.clicks} >= 0`),
    check("search_daily_totals_impressions_check", sql`${table.impressions} >= 0`),
    check("search_daily_totals_position_check", sql`${table.position} >= 0`),
  ],
);

const day = () =>
  date("day", { mode: "string" })
    .notNull()
    .references(() => searchDailyTotals.day, { onDelete: "cascade" });

/** Google leaves anonymised queries out, so a day's rows sum to less than its totals. */
export const searchDailyQueries = pgTable(
  "search_daily_queries",
  { day: day(), query: text("query").notNull(), ...figures },
  (table) => [
    primaryKey({ columns: [table.day, table.query] }),
    check("search_daily_queries_clicks_check", sql`${table.clicks} >= 0`),
    check("search_daily_queries_impressions_check", sql`${table.impressions} >= 0`),
    check("search_daily_queries_position_check", sql`${table.position} >= 0`),
  ],
);

/** `path` is the path on the canonical origin, and the whole URL for any other host of the Domain property. */
export const searchDailyPages = pgTable(
  "search_daily_pages",
  { day: day(), path: text("path").notNull(), ...figures },
  (table) => [
    primaryKey({ columns: [table.day, table.path] }),
    check("search_daily_pages_clicks_check", sql`${table.clicks} >= 0`),
    check("search_daily_pages_impressions_check", sql`${table.impressions} >= 0`),
    check("search_daily_pages_position_check", sql`${table.position} >= 0`),
  ],
);

export const searchDailyDimensionValues = pgTable(
  "search_daily_dimension_values",
  {
    day: day(),
    dimension: searchDimensionEnum("dimension").notNull(),
    value: text("value").notNull(),
    ...figures,
  },
  (table) => [
    primaryKey({ columns: [table.day, table.dimension, table.value] }),
    check("search_daily_dimension_values_clicks_check", sql`${table.clicks} >= 0`),
    check("search_daily_dimension_values_impressions_check", sql`${table.impressions} >= 0`),
    check("search_daily_dimension_values_position_check", sql`${table.position} >= 0`),
  ],
);

/** What Google said about `/sitemap.xml` on the London day it was read. */
export const searchSitemapDays = pgTable(
  "search_sitemap_days",
  {
    day: date("day", { mode: "string" }).primaryKey(),
    lastSubmittedAt: timestamp("last_submitted_at", { withTimezone: true }),
    lastDownloadedAt: timestamp("last_downloaded_at", { withTimezone: true }),
    isPending: boolean("is_pending").notNull(),
    errors: integer("errors").notNull(),
    warnings: integer("warnings").notNull(),
  },
  (table) => [
    check("search_sitemap_days_errors_check", sql`${table.errors} >= 0`),
    check("search_sitemap_days_warnings_check", sql`${table.warnings} >= 0`),
  ],
);

export const searchSitemapContents = pgTable(
  "search_sitemap_contents",
  {
    day: date("day", { mode: "string" })
      .notNull()
      .references(() => searchSitemapDays.day, { onDelete: "cascade" }),
    type: text("type").notNull(),
    submitted: integer("submitted").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.day, table.type] }),
    check("search_sitemap_contents_submitted_check", sql`${table.submitted} >= 0`),
  ],
);

/** One row per path in the sitemap, updated in place with the latest inspection. Unchecked paths hold nulls. */
export const searchIndexPages = pgTable(
  "search_index_pages",
  {
    path: text("path").primaryKey(),
    verdict: indexVerdictEnum("verdict"),
    coverageState: text("coverage_state"),
    googleCanonical: text("google_canonical"),
    lastCrawledAt: timestamp("last_crawled_at", { withTimezone: true }),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "search_index_pages_checked_check",
      sql`(${table.checkedAt} is null) = (${table.verdict} is null) and (${table.checkedAt} is null) = (${table.coverageState} is null)`,
    ),
    check(
      "search_index_pages_unchecked_check",
      sql`${table.checkedAt} is not null or (${table.googleCanonical} is null and ${table.lastCrawledAt} is null)`,
    ),
  ],
);
