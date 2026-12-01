import { describe, expect, it } from "vitest";
import { check } from "./check";
import { fixtureContent, worldOf } from "./fixture";

const { payload, solution, id } = worldOf(fixtureContent);
const right = { who: id("Dunn"), how: id("The cord"), when: id("Eight") };

describe("accusation check", () => {
  it("accepts the right triple and returns the summing-up", () => {
    const result = check(payload, solution, right);
    expect(result.correct).toBe(true);
    expect(result.epilogue).toEqual([
      ...fixtureContent.facts.map(({ sentence }) => sentence),
      "The accusation holds. Who: Dunn. How: The cord. When: Eight.",
    ]);
  });

  it("ends the summing-up with the authored text when the content has one", () => {
    const world = worldOf({ ...fixtureContent, summingUp: "Dunn had the cord." });
    expect(check(world.payload, world.solution, right).epilogue?.at(-1)).toBe(
      "Dunn had the cord.",
    );
    expect(
      check(world.payload, world.solution, { ...right, who: id("Ives") }),
    ).toEqual({ correct: false });
  });

  it("gives every wrong triple the same bare failure", () => {
    const oneWrong = [
      { ...right, who: id("Ives") },
      { ...right, how: id("The glass") },
      { ...right, when: id("Ten") },
    ];
    const threeWrong = {
      who: id("Pell"),
      how: id("The poker"),
      when: id("Six"),
    };
    for (const answer of [...oneWrong, threeWrong]) {
      expect(check(payload, solution, answer)).toStrictEqual({
        correct: false,
      });
    }
  });

  it("rejects an option of the wrong kind or an unknown id", () => {
    expect(
      check(payload, solution, { ...right, who: id("Eight") }).correct,
    ).toBe(false);
    expect(
      check(payload, solution, { ...right, when: "not-an-option" }).correct,
    ).toBe(false);
  });
});
