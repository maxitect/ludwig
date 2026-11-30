CREATE OR REPLACE FUNCTION public.trg_accusation_fact_eliminations_fill_puzzle_id()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  IF NEW.puzzle_id IS NULL THEN
    SELECT f.puzzle_id INTO NEW.puzzle_id
    FROM public.accusation_facts f
    WHERE f.id = NEW.fact_id;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_accusation_fact_eliminations_fill_puzzle_id
  BEFORE INSERT ON public.accusation_fact_eliminations
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_accusation_fact_eliminations_fill_puzzle_id();
