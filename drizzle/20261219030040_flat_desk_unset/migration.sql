ALTER TABLE "user_settings" ALTER COLUMN "flat_desk" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_settings" ALTER COLUMN "flat_desk" DROP NOT NULL;--> statement-breakpoint
UPDATE "user_settings" SET "flat_desk" = NULL WHERE "flat_desk" = false;