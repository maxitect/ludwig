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

  it("starts a new visitor on clue 1, however many are open", () => {
    expect(trailAction(slots(3), solved())).toEqual({ label: "Start with clue 1", href: "/puzzles/x/1", first: true });
  });

  it("continues clue 1 once it is started", () => {
    expect(trailAction(slots(3), solved(), true)).toEqual({ label: "Continue: clue 1", href: "/puzzles/x/1", first: false });
  });

  it("continues on the next unsolved open clue", () => {
    expect(trailAction(slots(3), solved(1, 2))).toEqual({ label: "Continue: clue 3", href: "/puzzles/x/3", first: false });
  });

  it("shows the case file when every released clue is solved", () => {
    expect(trailAction(slots(2), solved(1, 2))).toEqual({ label: "See your case file", href: "#steps-heading", first: false });
  });

  it("goes to the end of the case file once the case is closed", () => {
    expect(trailAction(slots(7), solved(1, 2, 3, 4, 5, 6, 7)).href).toBe("#case-file-end");
  });
});
