CREATE OR REPLACE FUNCTION public.trg_events_require_kind_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  takes_puzzle boolean;
BEGIN
  SELECT k.takes_puzzle INTO takes_puzzle
  FROM public.event_kinds k
  WHERE k.key = NEW.kind_key;

  IF takes_puzzle THEN
    IF NEW.puzzle_id IS NULL THEN
      RAISE EXCEPTION 'event kind % needs a puzzle_id', NEW.kind_key
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.utm_source IS NOT NULL OR NEW.utm_medium IS NOT NULL OR NEW.utm_campaign IS NOT NULL THEN
      RAISE EXCEPTION 'event kind % takes no utm fields', NEW.kind_key
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  ELSE
    IF NEW.puzzle_id IS NOT NULL THEN
      RAISE EXCEPTION 'event kind % takes no puzzle_id', NEW.kind_key
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.utm_source IS NULL THEN
      RAISE EXCEPTION 'event kind % needs a utm_source', NEW.kind_key
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_events_require_kind_columns
  BEFORE INSERT OR UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_events_require_kind_columns();
