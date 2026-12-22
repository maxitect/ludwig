import { describe, expect, it } from "vitest";
import { trailAction, type TrailSlot } from "./trail-step-states";

const slots = (released: number): TrailSlot[] =>
  Array.from({ length: 7 }, (_, index) => {
    const position = index + 1;
    const base = { position, postmark: `${19 + position} December` };
    return position <= released
      ? { ...base, released: true, id: `id-${position}`, title: "T", href: `/puzzles/x/${position}`, leadIn: null }
      : { ...base, released: false, opens: base.postmark };
  });
const solved = (...positions: number[]) => new Set(positions.map((position) => `id-${position}`));

describe("trailAction", () => {
  it("points at the notice before step 1 opens", () => {
    expect(trailAction(slots(0), solved())).toEqual({ label: "See when it starts", href: "#notice-heading", first: false });
  });

  it.each(["first", "second", "third", "fourth", "fifth", "sixth", "seventh"].map((word, index) => [index + 1, word]))(
    "plays clue %i as the %s, with or without progress",
    (position, word) => {
      const before = Array.from({ length: Number(position) - 1 }, (_, index) => index + 1);
      const action = { label: `Play the ${word} clue`, href: `/puzzles/x/${position}` };
      expect(trailAction(slots(7), solved(...before))).toEqual({ ...action, first: position === 1 });
      expect(trailAction(slots(7), solved(...before), true)).toEqual({ ...action, first: false });
    },
  );

  it("plays the first clue for a new visitor, however many are open", () => {
    expect(trailAction(slots(3), solved())).toEqual({ label: "Play the first clue", href: "/puzzles/x/1", first: true });
  });

  it("says when the next clue opens once every released clue is solved", () => {
    expect(trailAction(slots(3), solved(1, 2, 3))).toEqual({ label: "The fourth clue opens on 23 December", href: null, first: false });
  });

  it("words the last clue's opening by the occasion", () => {
    const closing = slots(6).map((slot) =>
      slot.released ? slot : { ...slot, opens: "on the day the special airs" },
    );
    expect(trailAction(closing, solved(1, 2, 3, 4, 5, 6)).label).toBe("The seventh clue opens on the day the special airs");
  });

  it("names no day for a step that is past its date and not built", () => {
    const unbuilt = slots(2).map((slot) => (slot.released ? slot : { ...slot, opens: null }));
    expect(trailAction(unbuilt, solved(1, 2))).toEqual({ label: "The next clue is not out yet", href: null, first: false });
  });

  it("goes to the end of the case file once the case is closed", () => {
    expect(trailAction(slots(7), solved(1, 2, 3, 4, 5, 6, 7)).href).toBe("#case-file-end");
  });
});
