import { findDifferenceAlong } from "./regions";
import type { Answer, Payload, Solution } from "./schema";

/** Correct when the rays find every difference's region. */
export function check(_payload: Payload, solution: Solution, { rays }: Answer) {
  const found = new Set(
    rays.flatMap((ray) => findDifferenceAlong(solution, ray)?.index ?? []),
  );
  return { correct: found.size === solution.length };
}
