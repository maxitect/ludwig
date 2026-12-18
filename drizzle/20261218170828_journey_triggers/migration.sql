UPDATE public.event_kinds SET takes_utm = true WHERE key = 'landing';
--> statement-breakpoint
INSERT INTO public.event_kinds (key, takes_puzzle, takes_utm, takes_visitor, takes_path, takes_referrer, sort)
VALUES ('entry', false, false, true, true, true, 7),
       ('page_step', false, false, true, true, false, 8)
ON CONFLICT (key) DO NOTHING;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.trg_events_require_kind_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  kind public.event_kinds%ROWTYPE;
BEGIN
  SELECT * INTO kind
  FROM public.event_kinds k
  WHERE k.key = NEW.kind_key;

  IF kind.takes_puzzle THEN
    IF NEW.puzzle_id IS NULL THEN
      RAISE EXCEPTION 'event kind % needs a puzzle_id', NEW.kind_key
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  ELSIF NEW.puzzle_id IS NOT NULL THEN
    RAISE EXCEPTION 'event kind % takes no puzzle_id', NEW.kind_key
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;

  IF kind.takes_utm THEN
    IF NEW.utm_source IS NULL THEN
      RAISE EXCEPTION 'event kind % needs a utm_source', NEW.kind_key
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  ELSIF NEW.utm_source IS NOT NULL OR NEW.utm_medium IS NOT NULL OR NEW.utm_campaign IS NOT NULL THEN
    RAISE EXCEPTION 'event kind % takes no utm fields', NEW.kind_key
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;

  IF kind.takes_visitor AND NEW.visitor_id IS NULL THEN
    RAISE EXCEPTION 'event kind % needs a visitor_id', NEW.kind_key
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;

  IF kind.takes_path THEN
    IF NEW.path IS NULL THEN
      RAISE EXCEPTION 'event kind % needs a path', NEW.kind_key
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  ELSIF NEW.path IS NOT NULL THEN
    RAISE EXCEPTION 'event kind % takes no path', NEW.kind_key
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;

  IF NOT kind.takes_referrer AND NEW.referrer_host IS NOT NULL THEN
    RAISE EXCEPTION 'event kind % takes no referrer_host', NEW.kind_key
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.trg_visitors_delete_journey_events()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  DELETE FROM public.events e
  USING public.event_kinds k
  WHERE e.visitor_id = OLD.id
    AND k.key = e.kind_key
    AND k.takes_visitor;
  RETURN OLD;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_visitors_delete_journey_events
  BEFORE DELETE ON public.visitors
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_visitors_delete_journey_events();
