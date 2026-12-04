import { describe, expect, it } from "vitest";
import { COVER, KNOT } from "./cover";
import { UNTIE_MS, UNTIE_OPEN_AT, untieFrame } from "./untie";

const GONE = "M0 0";

describe("untieFrame", () => {
  it("starts as the tied cover: straight runs through the knot, both loops, the knot wrap", () => {
    const tied = untieFrame(0);
    expect(tied.left).toBe("M-6 512 C126.7 512 259.3 512 392 512");
    expect(tied.up).toBe("M392 -6 C392 166.7 392 339.3 392 512");
    expect(tied["shadow-left"]).toBe(tied.left);
    expect(tied["loop-right"]).not.toBe(GONE);
    expect(tied["loop-left"]).not.toBe(GONE);
    expect(tied.knot).not.toBe(GONE);
  });

  it("pulls the right tail at once, the press being the pull", () => {
    expect(untieFrame(40)["tail-right"]).not.toBe(untieFrame(0)["tail-right"]);
    expect(untieFrame(40)["tail-left"]).toBe(untieFrame(0)["tail-left"]);
  });

  it("draws the pulled loop through first, then the other, then unwinds the knot", () => {
    const firstGone = (part: "loop-right" | "loop-left" | "knot") =>
      Array.from({ length: UNTIE_MS / 10 }, (_, i) => i * 10).find((t) => untieFrame(t)[part] === GONE);
    const right = firstGone("loop-right")!;
    const left = firstGone("loop-left")!;
    const knot = firstGone("knot")!;
    expect(right).toBeLessThan(left);
    expect(left).toBeLessThan(knot);
    expect(knot).toBeLessThanOrEqual(UNTIE_OPEN_AT);
  });

  it("lifts the slack runs off the board and peels them back from the knot", () => {
    const loose = untieFrame(UNTIE_OPEN_AT);
    expect(loose["shadow-left"]).not.toBe(loose.left);
    expect(loose.left).not.toContain("392 512");
  });

  it("ends with every run fallen open to its own side, its cord still there rather than drawn away", () => {
    const end = (d: string) => d.split(" ").slice(-2).map(Number);
    const last = untieFrame(UNTIE_MS);
    const ends = (["left", "right", "up", "down"] as const).map((run) => end(last[run]));
    for (const [x, y] of ends) {
      expect(Math.hypot(x - KNOT.x, y - KNOT.y)).toBeGreaterThan(60);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(COVER.width);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(COVER.height);
    }
  });
});
