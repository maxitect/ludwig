CREATE TABLE "web_daily_dimension_values" (
	"dimension_key" text,
	"day" date,
	"value" text,
	"visitors" integer NOT NULL,
	"page_views" integer NOT NULL,
	CONSTRAINT "web_daily_dimension_values_pkey" PRIMARY KEY("dimension_key","day","value"),
	CONSTRAINT "web_daily_dimension_values_visitors_check" CHECK ("visitors" >= 0),
	CONSTRAINT "web_daily_dimension_values_page_views_check" CHECK ("page_views" >= 0)
);
--> statement-breakpoint
CREATE TABLE "web_daily_paths" (
	"day" date,
	"path" text,
	"visitors" integer NOT NULL,
	"page_views" integer NOT NULL,
	CONSTRAINT "web_daily_paths_pkey" PRIMARY KEY("day","path"),
	CONSTRAINT "web_daily_paths_visitors_check" CHECK ("visitors" >= 0),
	CONSTRAINT "web_daily_paths_page_views_check" CHECK ("page_views" >= 0)
);
--> statement-breakpoint
CREATE TABLE "web_daily_totals" (
	"day" date PRIMARY KEY,
	"visitors" integer NOT NULL,
	"page_views" integer NOT NULL,
	CONSTRAINT "web_daily_totals_visitors_check" CHECK ("visitors" >= 0),
	CONSTRAINT "web_daily_totals_page_views_check" CHECK ("page_views" >= 0)
);
--> statement-breakpoint
CREATE TABLE "web_dimensions" (
	"key" text PRIMARY KEY,
	"sort" smallint NOT NULL
);
--> statement-breakpoint
CREATE INDEX "attempts_puzzle_id_idx" ON "attempts" ("puzzle_id");--> statement-breakpoint
CREATE INDEX "attempts_started_at_idx" ON "attempts" ("started_at");--> statement-breakpoint
CREATE INDEX "attempts_completed_at_idx" ON "attempts" ("completed_at");--> statement-breakpoint
CREATE INDEX "events_puzzle_id_occurred_at_idx" ON "events" ("puzzle_id","occurred_at");--> statement-breakpoint
ALTER TABLE "web_daily_dimension_values" ADD CONSTRAINT "web_daily_dimension_values_GvTHNsiQjJaA_fkey" FOREIGN KEY ("dimension_key") REFERENCES "web_dimensions"("key");--> statement-breakpoint
ALTER TABLE "web_daily_dimension_values" ADD CONSTRAINT "web_daily_dimension_values_day_web_daily_totals_day_fkey" FOREIGN KEY ("day") REFERENCES "web_daily_totals"("day") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "web_daily_paths" ADD CONSTRAINT "web_daily_paths_day_web_daily_totals_day_fkey" FOREIGN KEY ("day") REFERENCES "web_daily_totals"("day") ON DELETE CASCADE;