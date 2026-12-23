-- The account that takes an address over also takes the row's id, so the stop link in an email already sent still
-- stops the digest, and the time of its last email, so a repeat run the same day sends no second one.
CREATE OR REPLACE FUNCTION public.trg_fold_daily_subscriber_on_user()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  INSERT INTO public.user_settings (user_id, notify_digest, digest_sent_at, daily_subscriber_id)
  SELECT NEW.id, true, s.sent_at, s.id
    FROM public.daily_subscribers s
   WHERE s.email = lower(NEW.email) AND s.confirmed_at IS NOT NULL
  ON CONFLICT (user_id) DO UPDATE
    SET notify_digest = true,
        digest_sent_at = greatest(public.user_settings.digest_sent_at, excluded.digest_sent_at),
        daily_subscriber_id = excluded.daily_subscriber_id;
  DELETE FROM public.daily_subscribers WHERE email = lower(NEW.email);
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.trg_fold_daily_subscriber_on_confirm()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  account_id uuid;
BEGIN
  SELECT u.id INTO account_id FROM public."user" u
   WHERE lower(u.email) = NEW.email AND u.email_verified
   LIMIT 1;
  IF account_id IS NOT NULL THEN
    INSERT INTO public.user_settings (user_id, notify_digest, daily_subscriber_id)
    VALUES (account_id, true, NEW.id)
    ON CONFLICT (user_id) DO UPDATE
      SET notify_digest = true, daily_subscriber_id = excluded.daily_subscriber_id;
    DELETE FROM public.daily_subscribers WHERE id = NEW.id;
  END IF;
  RETURN NULL;
END;
$$;
