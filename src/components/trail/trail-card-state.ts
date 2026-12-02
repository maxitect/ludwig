import { NEW_WINDOW_DAYS } from "@/config/new-puzzles";
import {
  currentAirDate,
  formatDay,
  stepReleaseDate,
  TRAIL_STEPS,
} from "@/config/trail";
import { addDays } from "@/utils/london-time";

export type TrailCardState =
  | { kind: "gone" }
  | { kind: "coming"; line: string }
  | { kind: "open"; line: string };

/** What the home and Desk card says: a teaser until step 1 opens, the open count after, nothing once the New window past the air date has closed. */
export function trailCardState(
  released: number,
  today: string,
  airDate = currentAirDate(),
): TrailCardState {
  if (today > addDays(airDate, NEW_WINDOW_DAYS)) return { kind: "gone" };
  if (released === 0) {
    return {
      kind: "coming",
      line: `The first clue opens on ${formatDay(stepReleaseDate(1, airDate))}.`,
    };
  }
  const count = Math.min(released, TRAIL_STEPS);
  return {
    kind: "open",
    line: `${count} of ${TRAIL_STEPS} ${count === 1 ? "step is" : "steps are"} open today.`,
  };
}
