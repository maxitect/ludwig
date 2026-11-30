import type { Kind, Payload, Solution } from "./schema";

/** The ids in `all` that none of the `eliminated` lists rules out. */
export function remaining(
  all: readonly string[],
  eliminated: readonly (readonly string[])[],
) {
  const ruledOut = new Set(eliminated.flat());
  return all.filter((id) => !ruledOut.has(id));
}

const idsOf = (options: Payload["options"], kind: Kind) =>
  options.filter((option) => option.kind === kind).map(({ id }) => id);

/** For each kind, the option ids no fact eliminates. A valid puzzle leaves exactly one. */
export function survivors(
  options: Payload["options"],
  solution: Solution,
): Record<Kind, string[]> {
  const eliminated = solution.facts.map((fact) => fact.eliminatedOptionIds);
  return {
    who: remaining(idsOf(options, "who"), eliminated),
    how: remaining(idsOf(options, "how"), eliminated),
    when: remaining(idsOf(options, "when"), eliminated),
  };
}
