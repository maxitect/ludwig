import type { Attempt } from "./schema";

/** The attempt's choices keyed by kind, which `answerSchema` accepts only when all three kinds are chosen. */
export function answerFromAttempt({ choices }: Attempt) {
  return Object.fromEntries(choices.map(({ kind, optionId }) => [kind, optionId]));
}
