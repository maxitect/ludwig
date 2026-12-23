import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type PuzzleTypeKey, registry } from "./registry";
import { rulesFor } from "./rules";
import { samplePayloads } from "./sample-payloads";

describe("rulesFor", () => {
  it("gives every registry type a rules line", () => {
    for (const typeKey of Object.keys(registry)) {
      const rules = rulesFor(typeKey, samplePayloads[typeKey as PuzzleTypeKey]);
      expect(rules?.line.trim(), typeKey).toBeTruthy();
    }
  });

  it("is the one source the solve page and the print header read", () => {
    for (const file of ["src/components/puzzle/solve-chrome.tsx", "src/components/puzzle/print-header.tsx"]) {
      expect(readFileSync(file, "utf8"), file).toContain("rulesFor(typeKey, payload");
    }
  });

  it("tells a Fix the Diagram player what a wrong swap looks like, since it can also show a count of 1", () => {
    const text = (maxAdjustments: number) => {
      const { line, more } = rulesFor("gears", { maxAdjustments })!;
      return [line, ...more!].join(" ");
    };
    expect(text(1)).toMatch(/three things.*the swap was wrong, so undo it/);
    expect(text(0)).toMatch(/two things/);
    expect(text(0)).not.toMatch(/swap/);
  });

  it("words a clockwork train without the dance or the killing, and every other gear puzzle with them", () => {
    const text = (slug?: string) => JSON.stringify(rulesFor("gears", { maxAdjustments: 0 }, { slug }));
    const dance = /danc|killer|victim|accuse/i;
    expect(text("the-orrery")).not.toMatch(dance);
    expect(text("the-orrery")).toMatch(/Name the wheel/);
    expect(text("another")).toMatch(dance);
    expect(text()).toBe(text("another"));
  });

  it("has none for an unknown type", () => {
    expect(rulesFor("nope", {})).toBeNull();
    expect(rulesFor("toString", {})).toBeNull();
  });
});
