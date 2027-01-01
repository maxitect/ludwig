import { describe, it } from "vitest";
import { difficulties, type Difficulty } from "./pipeline";

/**
 * Registers a generator's property suite: the first `seeds` seeds of every difficulty. A few are enough to catch a
 * generator that stops filtering for uniqueness or grade; each daily it really makes is re-solved by `puzzles:verify`.
 */
export function generatorProperty<Name extends string>(
  names: ReadonlyArray<Name>,
  seeds: number,
  check: (name: Name, seed: string, difficulty: Difficulty) => void,
) {
  describe("property", () => {
    it.each(names.flatMap((name) => difficulties.map((difficulty) => ({ name, difficulty }))))(
      `$name difficulty $difficulty: ${seeds} seeds, each unique and solved by technique alone`,
      ({ name, difficulty }) => {
        for (let index = 0; index < seeds; index++) check(name, `property-${index}`, difficulty);
      },
      300_000,
    );
  });
}
