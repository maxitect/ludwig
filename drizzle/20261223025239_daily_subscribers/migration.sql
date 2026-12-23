CREATE TABLE "daily_subscribers" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"email" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	CONSTRAINT "daily_subscribers_email_lower" CHECK ("email" = lower("email")),
	CONSTRAINT "daily_subscribers_sent_after_confirmed" CHECK ("sent_at" is null or "confirmed_at" is not null)
);
