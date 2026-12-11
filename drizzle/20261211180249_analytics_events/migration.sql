CREATE TYPE "consent_decision" AS ENUM('granted', 'withdrawn');--> statement-breakpoint
CREATE TYPE "device_type" AS ENUM('desktop', 'mobile', 'tablet');--> statement-breakpoint
CREATE TABLE "consent_records" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"visitor_id" uuid NOT NULL,
	"notice_version" smallint NOT NULL,
	"decision" "consent_decision" NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_event_counts" (
	"day" date NOT NULL,
	"kind_key" text NOT NULL,
	"type_key" text,
	"utm_source" text,
	"country" text,
	"consented" boolean NOT NULL,
	"signed_in" boolean NOT NULL,
	"events" integer NOT NULL,
	CONSTRAINT "daily_event_counts_group_unique" UNIQUE NULLS NOT DISTINCT("day","kind_key","type_key","utm_source","country","consented","signed_in"),
	CONSTRAINT "daily_event_counts_events_check" CHECK ("events" > 0)
);
--> statement-breakpoint
CREATE TABLE "event_kinds" (
	"key" text PRIMARY KEY,
	"takes_puzzle" boolean NOT NULL,
	"sort" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"kind_key" text NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"puzzle_id" uuid,
	"visitor_id" uuid,
	"signed_in" boolean NOT NULL,
	"country" text,
	"device_type" "device_type" NOT NULL,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	CONSTRAINT "events_country_check" CHECK ("country" ~ '^[A-Z]{2}$')
);
--> statement-breakpoint
CREATE TABLE "visitors" (
	"id" uuid PRIMARY KEY,
	"consented_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "consent_records_visitor_id_idx" ON "consent_records" ("visitor_id");--> statement-breakpoint
CREATE INDEX "consent_records_recorded_at_idx" ON "consent_records" ("recorded_at");--> statement-breakpoint
CREATE INDEX "events_occurred_at_idx" ON "events" ("occurred_at");--> statement-breakpoint
CREATE INDEX "events_visitor_id_idx" ON "events" ("visitor_id");--> statement-breakpoint
ALTER TABLE "daily_event_counts" ADD CONSTRAINT "daily_event_counts_kind_key_event_kinds_key_fkey" FOREIGN KEY ("kind_key") REFERENCES "event_kinds"("key");--> statement-breakpoint
ALTER TABLE "daily_event_counts" ADD CONSTRAINT "daily_event_counts_type_key_puzzle_types_key_fkey" FOREIGN KEY ("type_key") REFERENCES "puzzle_types"("key");--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_kind_key_event_kinds_key_fkey" FOREIGN KEY ("kind_key") REFERENCES "event_kinds"("key");--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_puzzle_id_puzzles_id_fkey" FOREIGN KEY ("puzzle_id") REFERENCES "puzzles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_visitor_id_visitors_id_fkey" FOREIGN KEY ("visitor_id") REFERENCES "visitors"("id") ON DELETE SET NULL;