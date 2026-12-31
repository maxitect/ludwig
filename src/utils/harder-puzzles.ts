import { WHOLE_STORY_FROM_DIFFICULTY } from "@/config/reverse-chess";
import type { Payload } from "@/puzzles/reverse-chess/schema";

/**
 * The puzzles of The Whole Story that a solved puzzle leads on to: the ones this player has not solved, after a hard
 * Last Move. None for a puzzle of the group itself, or for a trail step, whose footer already says where to go.
 */
export function harderPuzzleIds({
  payload,
  difficulty,
  trail,
  groupIds,
  solvedIds,
}: {
  payload: Pick<Payload, "mode" | "wholeHistory">;
  difficulty: number;
  trail: boolean;
  groupIds: string[];
  solvedIds: ReadonlySet<string>;
}) {
  const leadsOn =
    !trail &&
    payload.mode === "last_move" &&
    !payload.wholeHistory &&
    difficulty >= WHOLE_STORY_FROM_DIFFICULTY;
  return leadsOn ? groupIds.filter((id) => !solvedIds.has(id)) : [];
}
