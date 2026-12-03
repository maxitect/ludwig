import { describe, expect, it } from "vitest";
import { plateLayout } from "./nameplate";

/** Every character half an em wide, so a line's width at size 1 is half its length. */
const measure = (line: string) => line.length * 0.5;
const PLATE = { width: 100, height: 40, size: 16, min: 10, leading: 1.2 };
const widest = (lines: string[], size: number) => Math.max(...lines.map(measure)) * size;

describe("plateLayout", () => {
  it("sets a short name on one line at full size, in capitals", () => {
    expect(plateLayout("Max Bell", measure, PLATE)).toEqual({ lines: ["MAX BELL"], size: 16 });
  });

  it("shrinks a name that nearly fits rather than breaking it", () => {
    const { lines, size } = plateLayout("Margaret Lockwood", measure, PLATE);
    expect(lines).toEqual(["MARGARET LOCKWOOD"]);
    expect(size).toBeCloseTo(100 / 8.5);
    expect(widest(lines, size)).toBeLessThanOrEqual(100);
  });

  it("breaks a 40-character name over two lines at the most even break, and fits both", () => {
    const name = "Alexandra Katherine Montgomery-Whitfield";
    expect(name).toHaveLength(40);
    const { lines, size } = plateLayout(name, measure, PLATE);
    expect(lines).toEqual(["ALEXANDRA KATHERINE", "MONTGOMERY-WHITFIELD"]);
    expect(widest(lines, size)).toBeLessThanOrEqual(PLATE.width);
    expect(2 * size * PLATE.leading).toBeLessThanOrEqual(PLATE.height);
  });

  it("shrinks a long name with no break on one line, never cutting it", () => {
    const name = "X".repeat(40);
    const { lines, size } = plateLayout(name, measure, PLATE);
    expect(lines).toEqual([name]);
    expect(widest(lines, size)).toBeLessThanOrEqual(PLATE.width + 1e-9);
  });

  it("collapses runs of space and trims the ends", () => {
    expect(plateLayout("  Ada   Lovelace ", measure, PLATE).lines).toEqual(["ADA LOVELACE"]);
  });
});
