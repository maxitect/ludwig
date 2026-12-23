import { describe, expect, it } from "vitest";
import { nextTrailStep, type TrailStepRow, trailSlots } from "./trail-slots";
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

const TODAY = "2026-11-30";

const threeReleased = [1, 2, 3, 4, 5, 6, 7].map((n) => row(n, n <= 3));

describe("trailSlots", () => {
  it("renders seven slots with no steps seeded", () => {
    const slots = trailSlots([], TODAY);
    expect(slots).toHaveLength(7);
    expect(slots[0]).toEqual({
      position: 1,
      postmark: "20 December",
      released: false,
      opens: "20 December",
    });
    expect(slots[5]).toMatchObject({ opens: "25 December" });
  });

  it("reads a step whose date has passed as not released, not as opening in the past", () => {
    const slots = trailSlots([], "2026-12-21");
    expect(slots[0]).toMatchObject({ released: false, opens: null });
    expect(slots[1]).toMatchObject({ opens: null });
    expect(slots[5]).toMatchObject({ opens: "25 December" });
  });

  it("names the last step's day by the occasion and dates only its postmark, seeded or not", () => {
    const last = {
      position: 7,
      postmark: "26 December",
      released: false,
      opens: "on the day the special airs",
    };
    expect(trailSlots([], TODAY)[6]).toEqual(last);
    expect(trailSlots(threeReleased, TODAY)[6]).toEqual({
      ...last,
      postmark: "25 December",
    });
  });

  it("gives an unreleased step no title, id or link", () => {
    const fourth = trailSlots(threeReleased, TODAY)[3];
    expect(fourth).toEqual({
      position: 4,
      postmark: "22 December",
      released: false,
      opens: "22 December",
    });
  });

  it("links a released step and carries its lead-in when the trail has one", () => {
    const [first, second] = trailSlots(threeReleased, TODAY);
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
  const slots = trailSlots(threeReleased, TODAY);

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

describe("nextTrailStep", () => {
  it("is the released step after this one", () => {
    expect(nextTrailStep(threeReleased, "slug-2")?.position).toBe(3);
  });

  it("is nothing while the step after is closed, after the last step, or off the trail", () => {
    expect(nextTrailStep(threeReleased, "slug-3")).toBeNull();
    expect(nextTrailStep([1, 2, 3, 4, 5, 6, 7].map((n) => row(n, true)), "slug-7")).toBeNull();
    expect(nextTrailStep(threeReleased, "elsewhere")).toBeNull();
  });
});
