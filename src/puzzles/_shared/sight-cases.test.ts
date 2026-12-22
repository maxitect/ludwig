import { describe, expect, it } from "vitest";
import { rulesFor } from "../rules";
import { CAMERA_CASE, PILLAR_CASES } from "./sight-cases";
import { lineOfSight } from "./visibility";

const sees = (lines: string[], from: [number, number], to: [number, number]) =>
  lineOfSight(
    { rows: lines.length, cols: lines[0].length, isBlocked: (row, col) => lines[row][col] === "#" },
    { row: from[0], col: from[1] },
    { row: to[0], col: to[1] },
  );

describe("the sightlines rule as written", () => {
  it("lineOfSight does what the text says", () => {
    // middle to middle, with a pillar beside the line: clear
    expect(sees(["...", "..#"], [1, 0], [0, 2])).toBe(true);
    // the line cuts only a sliver of the pillar: any touch blocks
    expect(sees(["...", ".#."], [1, 0], [0, 2])).toBe(false);
    // through the exact corner, one pillar beside it: not blocked
    expect(sees(["#..", "..."], [1, 0], [0, 1])).toBe(true);
    expect(sees(["...", ".#."], [1, 0], [0, 1])).toBe(true);
    // pillars on both sides of that corner: blocked
    expect(sees(["#..", ".#."], [1, 0], [0, 1])).toBe(false);
  });

  it("draws those cases with the verdicts their captions give", () => {
    expect(PILLAR_CASES.map(({ seen }) => seen)).toEqual([true, false, true, false]);
    for (const { caption, seen } of PILLAR_CASES) expect(caption.startsWith("Seen")).toBe(seen);
    expect(rulesFor("sightlines", {})?.sight).toBe("pillars");
  });

  it("draws the camera's view by cone and range alone", () => {
    const seen = new Set(CAMERA_CASE.seen.map(({ row, col }) => `${row},${col}`));
    expect(seen.has("3,1")).toBe(true); // its own cell
    expect(seen.has("0,1")).toBe(true); // on the cone's edge, at the range
    expect(seen.has("1,3")).toBe(true); // beyond the wall
    expect(seen.has("0,3")).toBe(false); // past the range
    expect(seen.has("3,0")).toBe(false); // outside the cone
    expect(rulesFor("cctv-maze", {})?.sight).toBe("camera");
  });
});
