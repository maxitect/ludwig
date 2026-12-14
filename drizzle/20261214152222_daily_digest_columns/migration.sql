ALTER TABLE "user_settings" ADD COLUMN "notify_digest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "digest_sent_at" timestamp with time zone;