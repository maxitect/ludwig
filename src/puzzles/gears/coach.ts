import { HALF_PHASES } from "./dance";

const CONVERGENCES = HALF_PHASES / 2;

export const positionKey = (convergence: number, crank: number) =>
  `${convergence}:${crank}`;

/**
 * The guided first step for a player who has never solved a gear puzzle. It reads only which crank numbers
 * have been visited at which convergence, never the diagram or the count, so it cannot hint at the answer.
 */
export function coachLine(
  visited: ReadonlySet<string>,
  convergence: number,
  cranks: number,
) {
  if (visited.size <= 1) {
    return "New to the gears? Press + to turn the crank one tooth, and watch the count.";
  }
  const triedAt = (at: number) =>
    Array.from({ length: cranks }, (_, crank) => crank).filter((crank) =>
      visited.has(positionKey(at, crank)),
    ).length;
  const tried = triedAt(convergence);
  if (tried < cranks) {
    return `Press + until the count says exactly 1, then press Accuse. Tried ${tried} of ${cranks} crank numbers at convergence ${convergence}.`;
  }
  const next = Array.from(
    { length: CONVERGENCES - 1 },
    (_, i) => ((convergence + i) % CONVERGENCES) + 1,
  ).find((at) => triedAt(at) < cranks);
  return next === undefined
    ? "You have tried every crank number at every convergence. Go round again and press Accuse where the count says exactly 1."
    : `All ${cranks} crank numbers tried at convergence ${convergence}. Never saw exactly 1? Move the slider to ${next} and turn the crank all the way round again.`;
}
