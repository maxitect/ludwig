CREATE TYPE "index_verdict" AS ENUM('VERDICT_UNSPECIFIED', 'PASS', 'PARTIAL', 'FAIL', 'NEUTRAL');--> statement-breakpoint
CREATE TYPE "search_dimension" AS ENUM('country', 'device');--> statement-breakpoint
ALTER TYPE "cron_metric" ADD VALUE 'inspected';--> statement-breakpoint
CREATE TABLE "search_daily_dimension_values" (
	"day" date,
	"dimension" "search_dimension",
	"value" text,
	"clicks" integer NOT NULL,
	"impressions" integer NOT NULL,
	"position" double precision NOT NULL,
	CONSTRAINT "search_daily_dimension_values_pkey" PRIMARY KEY("day","dimension","value"),
	CONSTRAINT "search_daily_dimension_values_clicks_check" CHECK ("clicks" >= 0),
	CONSTRAINT "search_daily_dimension_values_impressions_check" CHECK ("impressions" >= 0),
	CONSTRAINT "search_daily_dimension_values_position_check" CHECK ("position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "search_daily_pages" (
	"day" date,
	"path" text,
	"clicks" integer NOT NULL,
	"impressions" integer NOT NULL,
	"position" double precision NOT NULL,
	CONSTRAINT "search_daily_pages_pkey" PRIMARY KEY("day","path"),
	CONSTRAINT "search_daily_pages_clicks_check" CHECK ("clicks" >= 0),
	CONSTRAINT "search_daily_pages_impressions_check" CHECK ("impressions" >= 0),
	CONSTRAINT "search_daily_pages_position_check" CHECK ("position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "search_daily_queries" (
	"day" date,
	"query" text,
	"clicks" integer NOT NULL,
	"impressions" integer NOT NULL,
	"position" double precision NOT NULL,
	CONSTRAINT "search_daily_queries_pkey" PRIMARY KEY("day","query"),
	CONSTRAINT "search_daily_queries_clicks_check" CHECK ("clicks" >= 0),
	CONSTRAINT "search_daily_queries_impressions_check" CHECK ("impressions" >= 0),
	CONSTRAINT "search_daily_queries_position_check" CHECK ("position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "search_daily_totals" (
	"day" date PRIMARY KEY,
	"clicks" integer NOT NULL,
	"impressions" integer NOT NULL,
	"position" double precision NOT NULL,
	CONSTRAINT "search_daily_totals_clicks_check" CHECK ("clicks" >= 0),
	CONSTRAINT "search_daily_totals_impressions_check" CHECK ("impressions" >= 0),
	CONSTRAINT "search_daily_totals_position_check" CHECK ("position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "search_index_pages" (
	"path" text PRIMARY KEY,
	"verdict" "index_verdict",
	"coverage_state" text,
	"google_canonical" text,
	"last_crawled_at" timestamp with time zone,
	"checked_at" timestamp with time zone,
	CONSTRAINT "search_index_pages_checked_check" CHECK (("checked_at" is null) = ("verdict" is null) and ("checked_at" is null) = ("coverage_state" is null)),
	CONSTRAINT "search_index_pages_unchecked_check" CHECK ("checked_at" is not null or ("google_canonical" is null and "last_crawled_at" is null))
);
--> statement-breakpoint
CREATE TABLE "search_sitemap_contents" (
	"day" date,
	"type" text,
	"submitted" integer NOT NULL,
	CONSTRAINT "search_sitemap_contents_pkey" PRIMARY KEY("day","type"),
	CONSTRAINT "search_sitemap_contents_submitted_check" CHECK ("submitted" >= 0)
);
--> statement-breakpoint
CREATE TABLE "search_sitemap_days" (
	"day" date PRIMARY KEY,
	"last_submitted_at" timestamp with time zone,
	"last_downloaded_at" timestamp with time zone,
	"is_pending" boolean NOT NULL,
	"errors" integer NOT NULL,
	"warnings" integer NOT NULL,
	CONSTRAINT "search_sitemap_days_errors_check" CHECK ("errors" >= 0),
	CONSTRAINT "search_sitemap_days_warnings_check" CHECK ("warnings" >= 0)
);
--> statement-breakpoint
ALTER TABLE "search_daily_dimension_values" ADD CONSTRAINT "search_daily_dimension_values_day_search_daily_totals_day_fkey" FOREIGN KEY ("day") REFERENCES "search_daily_totals"("day") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "search_daily_pages" ADD CONSTRAINT "search_daily_pages_day_search_daily_totals_day_fkey" FOREIGN KEY ("day") REFERENCES "search_daily_totals"("day") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "search_daily_queries" ADD CONSTRAINT "search_daily_queries_day_search_daily_totals_day_fkey" FOREIGN KEY ("day") REFERENCES "search_daily_totals"("day") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "search_sitemap_contents" ADD CONSTRAINT "search_sitemap_contents_day_search_sitemap_days_day_fkey" FOREIGN KEY ("day") REFERENCES "search_sitemap_days"("day") ON DELETE CASCADE;