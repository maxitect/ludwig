import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ogPng, PuzzleCard } from "@/lib/og/card";
import { previewPng } from "@/lib/og/preview-png";
import { Preview } from "@/puzzles/reverse-chess/preview";
import { payloadSchema } from "@/puzzles/reverse-chess/schema";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { createElement } from "react";

const preview = previewPng(
  createElement(Preview, { payload: payloadSchema.parse(samplePayloads["reverse-chess"]) }),
  1040,
  780,
);
const card = (seed: string) =>
  ogPng(createElement(PuzzleCard, { category: "Crossword", title: "Paper Round", difficulty: 2, preview, seed }));

describe("puzzle card", () => {
  it("is byte-identical on every render of one seed, and differs between seeds", async () => {
    const [a, b, other] = await Promise.all([card("crossword/paper-round"), card("crossword/paper-round"), card("crossword/other")]);
    expect(Buffer.compare(a, b)).toBe(0);
    expect(Buffer.compare(a, other)).not.toBe(0);
    expect(a.length).toBeLessThan(300 * 1024);
  });

  it("draws from a puzzle's load.ts payload and never imports a solution or a checker", () => {
    const route = readFileSync("src/app/(app)/puzzles/[type]/[slug]/opengraph-image.tsx", "utf8");
    expect(route).toContain("getPuzzleForPlay");
    expect(route).not.toMatch(/load-solution|loadSolution|check"|checkAnswer/);
  });
});
