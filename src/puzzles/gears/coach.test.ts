import { describe, expect, it } from "vitest";
import { coachLine, positionKey } from "./coach";

const keys = (convergence: number, cranks: number[]) =>
  cranks.map((crank) => positionKey(convergence, crank));
const upTo = (n: number) => Array.from({ length: n }, (_, crank) => crank);

describe("coachLine", () => {
  it("opens with the first press", () => {
    expect(coachLine(new Set(keys(1, [0])), 1, 16)).toMatch(/Press \+/);
  });

  it("counts the crank numbers tried at this convergence", () => {
    expect(coachLine(new Set(keys(1, [0, 1, 2])), 1, 16)).toContain("then press Accuse. Tried 3 of 16 crank numbers at convergence 1");
  });

  it("sends the player to the next untried convergence after a full turn", () => {
    expect(coachLine(new Set(keys(1, upTo(16))), 1, 16)).toContain("Move the slider to 2");
    expect(coachLine(new Set([...keys(1, upTo(16)), ...keys(2, upTo(16))]), 2, 16)).toContain("Move the slider to 3");
    expect(coachLine(new Set([...keys(8, upTo(16))]), 8, 16)).toContain("Move the slider to 1");
  });

  it("says so when every position has been visited", () => {
    const all = new Set(upTo(8).flatMap((i) => keys(i + 1, upTo(16))));
    expect(coachLine(all, 4, 16)).toContain("every convergence");
  });
});
