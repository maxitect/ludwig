import { describe, expect, it } from "vitest";
import { leakedWord } from "./standards";

describe("leakedWord", () => {
  it("finds a short function word in its own clue", () => {
    expect(leakedWord(["AND"], "Bread and butter link")).toBe("AND");
  });

  it("lets a title use the, and and for", () => {
    expect(leakedWord(["AND", "THE"], "The And Hour", true)).toBeUndefined();
  });

  it("finds a title word that sits inside an entry", () => {
    expect(leakedWord(["SURGEON"], "Sudden Urge", true)).toBe("URGE");
  });
});
