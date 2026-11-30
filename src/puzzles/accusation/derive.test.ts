import { describe, expect, it } from "vitest";
import { remaining, survivors } from "./derive";
import { fixtureContent, worldOf } from "./fixture";

describe("accusation derive", () => {
  it("keeps the ids no list eliminates", () => {
    expect(remaining(["a", "b", "c"], [["a"], ["c", "x"]])).toEqual(["b"]);
    expect(remaining(["a", "b"], [])).toEqual(["a", "b"]);
  });

  it("leaves one survivor per kind for the fixture", () => {
    const { payload, solution, id } = worldOf(fixtureContent);
    expect(survivors(payload.options, solution)).toEqual({
      who: [id("Dunn")],
      how: [id("The cord")],
      when: [id("Eight")],
    });
  });
});
