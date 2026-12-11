type Fired = "puzzle_started" | "puzzle_solved";

/**
 * Decides which play events a solve page fires, so each fires once: a start on the first edit of an attempt
 * that was not already under way (a resume adds none), and a solve on the first correct check of a puzzle that was not already solved.
 */
export function createPlayTracker({
  underway,
  solved,
}: {
  underway: boolean;
  solved: boolean;
}) {
  let started = underway || solved;
  let solvedFired = solved;
  return {
    /** The attempt was found under way after the tracker was made (signed-out progress is read after mount). */
    resume() {
      started = true;
    },
    edit(): Fired[] {
      if (started) return [];
      started = true;
      return ["puzzle_started"];
    },
    solve(): Fired[] {
      if (solvedFired) return [];
      solvedFired = true;
      const fired: Fired[] = started ? [] : ["puzzle_started"];
      started = true;
      return [...fired, "puzzle_solved"];
    },
  };
}
