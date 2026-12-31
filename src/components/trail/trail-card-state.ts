import {
  currentAirDate,
  formatDay,
  stepReleaseDate,
  TRAIL_STEPS,
} from "@/config/trail";

/** How many steps are due to be open on the London day `today`, by the calendar alone. */
export const stepsDue = (today: string, airDate = currentAirDate()) =>
  Array.from({ length: TRAIL_STEPS }, (_, index) => stepReleaseDate(index + 1, airDate)).filter((date) => date <= today)
    .length;

/** What the home and Desk card says: a teaser until step 1 opens, the open count after. */
export function trailCardState(released: number, airDate = currentAirDate()) {
  if (released === 0) {
    return {
      open: false,
      line: `The first clue opens on ${formatDay(stepReleaseDate(1, airDate))}.`,
    };
  }
  const count = Math.min(released, TRAIL_STEPS);
  return {
    open: true,
    line: `${count} of ${TRAIL_STEPS} ${count === 1 ? "step is" : "steps are"} open today.`,
  };
}
