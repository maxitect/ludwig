import { describe, expect, it } from "vitest";
import { type TrailStepRow, trailSlots } from "./trail-slots";
import { trailStepStates } from "./trail-step-states";

const row = (position: number, released: boolean): TrailStepRow => ({
  id: `id-${position}`,
  typeKey: "acrostic",
  slug: position === 1 ? "the-guest-register" : `slug-${position}`,
  title: `Title ${position}`,
  position,
  opens: `2026-12-${18 + position}`,
  released,
});

const threeReleased = [1, 2, 3, 4, 5, 6, 7].map((n) => row(n, n <= 3));

describe("trailSlots", () => {
  it("renders seven slots with no steps seeded", () => {
    const slots = trailSlots([]);
    expect(slots).toHaveLength(7);
    expect(slots[0]).toEqual({
      position: 1,
      released: false,
      opens: "19 December",
    });
    expect(slots[5]).toMatchObject({ opens: "24 December" });
  });

  it("never prints the air date on the last step, seeded or not", () => {
    const last = { position: 7, released: false, opens: "on the day the special airs" };
    expect(trailSlots([])[6]).toEqual(last);
    expect(trailSlots(threeReleased)[6]).toEqual(last);
  });

  it("gives an unreleased step no title, id or link", () => {
    const fourth = trailSlots(threeReleased)[3];
    expect(fourth).toEqual({
      position: 4,
      released: false,
      opens: "22 December",
    });
  });

  it("links a released step and carries its lead-in when the trail has one", () => {
    const [first, second] = trailSlots(threeReleased);
    expect(first).toMatchObject({
      href: "/puzzles/acrostic/the-guest-register",
    });
    expect(first.released && first.leadIn).toMatch(
      /^The register for Christmas Eve/,
    );
    expect(second.released && second.leadIn).toBeNull();
  });
});

describe("trailStepStates", () => {
  const slots = trailSlots(threeReleased);

  it("with nothing solved: step 1 open, 2 and 3 locked, 4 to 7 unreleased", () => {
    expect(trailStepStates(slots, new Set())).toEqual([
      "open",
      "locked",
      "locked",
      "unreleased",
      "unreleased",
      "unreleased",
      "unreleased",
    ]);
  });

  it("solving step 1 solves it and opens step 2", () => {
    expect(trailStepStates(slots, new Set(["id-1"])).slice(0, 3)).toEqual([
      "solved",
      "open",
      "locked",
    ]);
  });

  it("a step solved out of order stays solved and opens nothing past a gap", () => {
    expect(trailStepStates(slots, new Set(["id-3"])).slice(0, 3)).toEqual([
      "open",
      "locked",
      "solved",
    ]);
  });
});
