import { describe, expect, it } from "vitest";
import { PULLS_TO_FREE } from "@/config/desk-fastening";
import { type DrawersAction, drawersReducer, initialDrawers, shutMessage } from "./model";

const run = (...actions: DrawersAction[]) => actions.reduce(drawersReducer, initialDrawers);
const pull: DrawersAction = { type: "press", place: "right-bottom", shut: "jam" };

describe("pulling a jammed drawer", () => {
  it("counts each pull up to the one that frees the scrap", () => {
    expect(run(pull).pulls["right-bottom"]).toBe(1);
    expect(run(pull, pull, pull).pulls["right-bottom"]).toBe(PULLS_TO_FREE);
    expect(run(pull, pull, pull, pull).pulls["right-bottom"]).toBe(PULLS_TO_FREE);
  });

  it("keeps the count while other drawers are opened, tried and looked away from", () => {
    const state = run(
      pull,
      pull,
      { type: "press", place: "left-middle", shut: null },
      { type: "press", place: "left-top", shut: "lock" },
      { type: "back" },
      { type: "look", view: "desk" },
    );
    expect(state.pulls).toEqual({ "right-bottom": 2 });
  });

  it("counts nothing for a lock or an open drawer", () => {
    expect(run({ type: "press", place: "left-top", shut: "lock" }, { type: "press", place: "left-middle", shut: null }).pulls).toEqual({});
  });

  it("changes a jam's words from the second pull, and never a lock's", () => {
    const jam = { place: "right-bottom", locked: true, fastening: "jam", message: "Caught." } as Parameters<typeof shutMessage>[0];
    expect(shutMessage(jam)).toBe("Caught.");
    expect(shutMessage(jam, 1)).toBe("Caught.");
    expect(shutMessage(jam, 2)).toBe("It gave a little.");
    expect(shutMessage(jam, 3)).toBe("The paper comes away.");
    expect(shutMessage({ place: "left-top", locked: true, fastening: "lock", message: "Locked up." }, 3)).toBe("Locked up.");
  });
});
