CREATE OR REPLACE FUNCTION public.check_reverse_chess_proof_step_positions(target uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  steps integer;
  highest integer;
BEGIN
  SELECT count(*), max(s.position) INTO steps, highest
  FROM public.reverse_chess_proof_steps s
  WHERE s.puzzle_id = target;
  IF highest <> steps THEN
    RAISE EXCEPTION 'reverse chess puzzle % has % proof steps with a last position of %: positions must run from 1 with no gaps',
      target, steps, highest
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.trg_reverse_chess_proof_step_positions()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    PERFORM public.check_reverse_chess_proof_step_positions(OLD.puzzle_id);
  END IF;
  IF TG_OP <> 'DELETE' THEN
    PERFORM public.check_reverse_chess_proof_step_positions(NEW.puzzle_id);
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER trg_reverse_chess_proof_steps_positions
  AFTER INSERT OR UPDATE OF puzzle_id, position OR DELETE ON public.reverse_chess_proof_steps
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_reverse_chess_proof_step_positions();
