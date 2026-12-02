import type { Answer, AttemptState } from "./schema";

/** The filled marks as the shaded cells of an answer; crosses are the player's notes and say nothing. */
export function answerFromAttempt({ marks }: AttemptState): Answer {
  return {
    shaded: marks.flatMap(({ row, col, mark }) =>
      mark === "fill" ? [{ row, col }] : [],
    ),
  };
}
