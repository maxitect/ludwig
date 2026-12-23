ALTER TABLE "daily_event_counts" ADD COLUMN "standalone" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "standalone" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "daily_event_counts" DROP CONSTRAINT "daily_event_counts_group_unique";--> statement-breakpoint
ALTER TABLE "daily_event_counts" ADD CONSTRAINT "daily_event_counts_group_unique" UNIQUE NULLS NOT DISTINCT("day","kind_key","type_key","utm_source","country","consented","signed_in","standalone");