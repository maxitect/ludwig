CREATE OR REPLACE FUNCTION public.trg_feedback_subject_check()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
DECLARE
  checked uuid;
  report_reason text;
  reason_subject public.feedback_subject;
  puzzle_links integer;
  type_links integer;
BEGIN
  IF TG_TABLE_NAME = 'feedback' THEN
    checked := NEW.id;
  ELSE
    checked := NEW.feedback_id;
  END IF;

  SELECT f.reason INTO report_reason FROM public.feedback f WHERE f.id = checked;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT count(*) INTO puzzle_links FROM public.feedback_puzzles p WHERE p.feedback_id = checked;
  SELECT count(*) INTO type_links FROM public.feedback_puzzle_types t WHERE t.feedback_id = checked;
  IF puzzle_links > 0 AND type_links > 0 THEN
    RAISE EXCEPTION 'feedback % has two subjects', checked
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;

  SELECT r.subject INTO reason_subject FROM public.feedback_reasons r WHERE r.key = report_reason;
  IF (reason_subject = 'puzzle') <> (puzzle_links > 0) THEN
    RAISE EXCEPTION 'feedback reason % does not fit the subject of %', report_reason, checked
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;

  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER trg_feedback_subject_check
  AFTER INSERT OR UPDATE OF reason ON public.feedback
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_feedback_subject_check();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER trg_feedback_puzzles_subject_check
  AFTER INSERT OR UPDATE ON public.feedback_puzzles
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_feedback_subject_check();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER trg_feedback_puzzle_types_subject_check
  AFTER INSERT OR UPDATE ON public.feedback_puzzle_types
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_feedback_subject_check();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.trg_feedback_puzzles_drop_report()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  -- Without its link a puzzle report would read as site feedback, so it goes with the link (and so with the puzzle).
  DELETE FROM public.feedback WHERE id = OLD.feedback_id;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_feedback_puzzles_drop_report
  AFTER DELETE ON public.feedback_puzzles
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_feedback_puzzles_drop_report();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.trg_puzzle_ratings_require_solve()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.attempts a
    WHERE a.user_id = NEW.user_id AND a.puzzle_id = NEW.puzzle_id AND a.completed_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'user % has not solved puzzle %', NEW.user_id, NEW.puzzle_id
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_puzzle_ratings_require_solve
  BEFORE INSERT OR UPDATE ON public.puzzle_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_puzzle_ratings_require_solve();
