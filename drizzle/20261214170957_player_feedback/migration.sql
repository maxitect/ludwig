CREATE TYPE "feedback_subject" AS ENUM('puzzle', 'general');--> statement-breakpoint
ALTER TYPE "cron_metric" ADD VALUE 'feedbackDeleted';--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
	"user_id" uuid,
	"reason" text NOT NULL,
	"body" text NOT NULL,
	"reply_email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "feedback_body_check" CHECK (char_length(btrim("body")) > 0 and char_length("body") <= 2000),
	CONSTRAINT "feedback_reply_email_check" CHECK ("reply_email" is null or ("user_id" is null and char_length("reply_email") <= 254))
);
--> statement-breakpoint
CREATE TABLE "feedback_puzzle_types" (
	"feedback_id" uuid PRIMARY KEY,
	"type" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback_puzzles" (
	"feedback_id" uuid PRIMARY KEY,
	"puzzle_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feedback_reasons" (
	"key" text PRIMARY KEY,
	"subject" "feedback_subject" NOT NULL,
	"sort" smallint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "puzzle_ratings" (
	"user_id" uuid,
	"puzzle_id" uuid,
	"liked" boolean NOT NULL,
	"rated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "puzzle_ratings_pkey" PRIMARY KEY("user_id","puzzle_id")
);
--> statement-breakpoint
CREATE INDEX "feedback_user_id_idx" ON "feedback" ("user_id");--> statement-breakpoint
CREATE INDEX "feedback_created_at_idx" ON "feedback" ("created_at");--> statement-breakpoint
CREATE INDEX "feedback_puzzles_puzzle_id_idx" ON "feedback_puzzles" ("puzzle_id");--> statement-breakpoint
CREATE INDEX "puzzle_ratings_puzzle_id_idx" ON "puzzle_ratings" ("puzzle_id");--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_reason_feedback_reasons_key_fkey" FOREIGN KEY ("reason") REFERENCES "feedback_reasons"("key");--> statement-breakpoint
ALTER TABLE "feedback_puzzle_types" ADD CONSTRAINT "feedback_puzzle_types_feedback_id_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedback"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "feedback_puzzle_types" ADD CONSTRAINT "feedback_puzzle_types_type_puzzle_types_key_fkey" FOREIGN KEY ("type") REFERENCES "puzzle_types"("key");--> statement-breakpoint
ALTER TABLE "feedback_puzzles" ADD CONSTRAINT "feedback_puzzles_feedback_id_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedback"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "feedback_puzzles" ADD CONSTRAINT "feedback_puzzles_puzzle_id_puzzles_id_fkey" FOREIGN KEY ("puzzle_id") REFERENCES "puzzles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "puzzle_ratings" ADD CONSTRAINT "puzzle_ratings_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "puzzle_ratings" ADD CONSTRAINT "puzzle_ratings_puzzle_id_puzzles_id_fkey" FOREIGN KEY ("puzzle_id") REFERENCES "puzzles"("id") ON DELETE CASCADE;