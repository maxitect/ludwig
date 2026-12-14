-- The digest is no longer about favourites (T268): carry every opt-in and the day's cursor over.
UPDATE "user_settings" SET "notify_digest" = "notify_favourites", "digest_sent_at" = "favourites_digest_at";
