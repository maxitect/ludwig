ALTER TABLE "event_kinds" ADD COLUMN "takes_utm" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "event_kinds" ADD COLUMN "takes_visitor" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "event_kinds" ADD COLUMN "takes_path" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "event_kinds" ADD COLUMN "takes_referrer" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "path" text;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "referrer_host" text;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_path_check" CHECK ("path" ~ '^/[^?#]*$' and char_length("path") <= 150);--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_referrer_host_check" CHECK ("referrer_host" ~ '^[^/?#[:space:]]+$' and char_length("referrer_host") <= 100);