import { survivors } from "./derive";
import { KINDS, type Answer, type Payload, type Solution } from "./schema";

/** The facts in order, the conclusion, then the authored summing-up when there is one. Built only for a correct answer. */
function summingUp(payload: Payload, solution: Solution, answer: Answer) {
  const label = (id: string) =>
    payload.options.find((option) => option.id === id)?.label ?? id;
  return [
    ...solution.facts.map(({ sentence }) => sentence),
    `The accusation holds. Who: ${label(answer.who)}. How: ${label(answer.how)}. When: ${label(answer.when)}.`,
    ...(solution.summingUp ? [solution.summingUp] : []),
  ];
}

/**
 * Correct only when all three choices are the one option of their kind that no fact eliminates.
 * The result is the same shape however many parts are wrong, and never says which.
 */
export function check(
  payload: Payload,
  solution: Solution,
  answer: Answer,
): { correct: boolean; epilogue?: string[] } {
  const left = survivors(payload.options, solution);
  const kindOf = new Map(payload.options.map(({ id, kind }) => [id, kind]));
  const correct = KINDS.every(
    (kind) =>
      kindOf.get(answer[kind]) === kind &&
      left[kind].length === 1 &&
      left[kind][0] === answer[kind],
  );
  return correct
    ? { correct, epilogue: summingUp(payload, solution, answer) }
    : { correct };
}
