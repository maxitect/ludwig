-- An address that asked for the morning email without an account is folded into the account that proves it owns it:
-- the account takes `notify_digest` and the row goes. Both orders are covered (verify after confirming, and confirm
-- after verifying), and an unconfirmed row is dropped, never turned into a choice.
CREATE OR REPLACE FUNCTION public.trg_fold_daily_subscriber_on_user()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.daily_subscribers s
     WHERE s.email = lower(NEW.email) AND s.confirmed_at IS NOT NULL
  ) THEN
    INSERT INTO public.user_settings (user_id, notify_digest)
    VALUES (NEW.id, true)
    ON CONFLICT (user_id) DO UPDATE SET notify_digest = true;
  END IF;
  DELETE FROM public.daily_subscribers WHERE email = lower(NEW.email);
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_fold_daily_subscriber_on_user
  AFTER INSERT OR UPDATE OF email, email_verified ON public."user"
  FOR EACH ROW
  WHEN (NEW.email_verified)
  EXECUTE FUNCTION public.trg_fold_daily_subscriber_on_user();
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
    INSERT INTO public.user_settings (user_id, notify_digest)
    VALUES (account_id, true)
    ON CONFLICT (user_id) DO UPDATE SET notify_digest = true;
    DELETE FROM public.daily_subscribers WHERE id = NEW.id;
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_fold_daily_subscriber_on_confirm
  AFTER UPDATE OF confirmed_at ON public.daily_subscribers
  FOR EACH ROW
  WHEN (OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.trg_fold_daily_subscriber_on_confirm();
--> statement-breakpoint
INSERT INTO public.event_kinds (key, takes_puzzle, takes_utm, takes_visitor, takes_path, takes_referrer, sort)
VALUES ('prompt_solves_shown', false, false, false, false, false, 13),
       ('prompt_solves_followed', false, false, false, false, false, 14),
       ('prompt_solves_signed_up', false, false, false, false, false, 15),
       ('prompt_streak_shown', false, false, false, false, false, 16),
       ('prompt_streak_followed', false, false, false, false, false, 17),
       ('prompt_streak_signed_up', false, false, false, false, false, 18),
       ('prompt_resume_shown', false, false, false, false, false, 19),
       ('prompt_resume_followed', false, false, false, false, false, 20),
       ('prompt_resume_signed_up', false, false, false, false, false, 21),
       ('prompt_casebook_shown', false, false, false, false, false, 22),
       ('prompt_casebook_followed', false, false, false, false, false, 23),
       ('prompt_casebook_signed_up', false, false, false, false, false, 24),
       ('prompt_daily_email_shown', false, false, false, false, false, 25),
       ('prompt_daily_email_followed', false, false, false, false, false, 26),
       ('prompt_daily_email_signed_up', false, false, false, false, false, 27),
       ('prompt_account_email_shown', false, false, false, false, false, 28),
       ('prompt_account_email_followed', false, false, false, false, false, 29),
       ('signup_email_ticked', false, false, false, false, false, 30)
ON CONFLICT (key) DO NOTHING;
