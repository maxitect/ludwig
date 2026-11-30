CREATE TABLE "trail_reminders" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"email" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	"reminded_at" timestamp with time zone,
	CONSTRAINT "trail_reminders_email_lower" CHECK ("email" = lower("email")),
	CONSTRAINT "trail_reminders_reminded_after_confirmed" CHECK ("reminded_at" is null or "confirmed_at" is not null)
);
