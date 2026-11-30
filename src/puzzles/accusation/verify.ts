import type { VerifyAuthoring } from "../registry";
import { remaining } from "./derive";
import { KINDS, type Content } from "./schema";

/**
 * Throws unless, for each kind, exactly one option survives all the facts, at least two facts
 * remove options of that kind, no single fact settles a kind alone, and every fact's source
 * puzzle sits in this puzzle's volume at a lower position.
 */
export function verifyAccusation(
  { options, facts }: Content,
  { placement, find }: Pick<VerifyAuthoring, "placement" | "find">,
) {
  const labels = KINDS.flatMap((kind) => options[kind]);
  if (new Set(labels).size !== labels.length) {
    throw new Error("option labels must be unique across the puzzle");
  }
  const kindOf = new Map(
    KINDS.flatMap((kind) => options[kind].map((label) => [label, kind] as const)),
  );
  for (const [index, { eliminates }] of facts.entries()) {
    if (new Set(eliminates).size !== eliminates.length) {
      throw new Error(`fact ${index + 1} eliminates an option more than once`);
    }
    for (const label of eliminates) {
      if (!kindOf.has(label)) {
        throw new Error(`fact ${index + 1} eliminates unknown option "${label}"`);
      }
    }
  }

  for (const kind of KINDS) {
    const eliminated = facts.map(({ eliminates }) =>
      eliminates.filter((label) => kindOf.get(label) === kind),
    );
    const left = remaining(options[kind], eliminated);
    if (left.length === 0) {
      throw new Error(`exactly one ${kind} option must survive: none does`);
    }
    if (left.length > 1) {
      throw new Error(
        `exactly one ${kind} option must survive: ${left.length} do (${left.join(", ")})`,
      );
    }
    if (eliminated.filter((list) => list.length > 0).length < 2) {
      throw new Error(
        `${kind} options must be removed by at least two different facts`,
      );
    }
    for (const [index, list] of eliminated.entries()) {
      if (remaining(options[kind], [list]).length === 1) {
        throw new Error(
          `fact ${index + 1} alone settles ${kind}: no single fact may reduce a kind to one option`,
        );
      }
    }
  }

  if (!placement?.volume || placement.volumePosition == null) {
    throw new Error("an accusation must sit in a volume, so its sources can be checked");
  }
  for (const [index, { source }] of facts.entries()) {
    const found = find?.(source.typeKey, source.slug);
    const name = `${source.typeKey}/${source.slug}`;
    if (!found) {
      throw new Error(`fact ${index + 1} source ${name} is not a content file`);
    }
    if (found.volume !== placement.volume) {
      throw new Error(
        `fact ${index + 1} source ${name} must be in the same volume as the accusation`,
      );
    }
    if (found.volumePosition == null || found.volumePosition >= placement.volumePosition) {
      throw new Error(
        `fact ${index + 1} source ${name} must be at a lower volume position than the accusation`,
      );
    }
  }
}
