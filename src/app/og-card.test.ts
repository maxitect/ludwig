import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ogPng, PuzzleCard } from "@/lib/og/card";
import { previewPng } from "@/lib/og/preview-png";
import { puzzlePreviewPng } from "@/lib/og/puzzle-preview";
import { Preview } from "@/puzzles/reverse-chess/preview";
import { payloadSchema } from "@/puzzles/reverse-chess/schema";
import { getPuzzleModule, registry, type PuzzleTypeKey } from "@/puzzles/registry";
import { samplePayloads } from "@/puzzles/sample-payloads";
import { scenes } from "@/puzzles/spot-difference/scenes";
import { createElement } from "react";
import sharp from "sharp";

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

  it("draws a scene's PNG still beside the title", async () => {
    const still = `data:image/png;base64,${readFileSync("public/scene-difference/room-12/card-still.png").toString("base64")}`;
    const png = await ogPng(createElement(PuzzleCard, { category: "Spot the difference", title: "Room 12", difficulty: 3, preview: still, seed: "scene-difference/room-12-3d" }));
    expect(Buffer.from(png).subarray(1, 4).toString()).toBe("PNG");
    expect(png.length).toBeLessThan(300 * 1024);
  });

  it("draws from a puzzle's load.ts payload and never imports a solution or a checker", () => {
    const route = readFileSync("src/app/(app)/puzzles/[type]/[slug]/opengraph-image.tsx", "utf8");
    expect(route).toContain("getPuzzleForPlay");
    expect(route).not.toMatch(/load-solution|loadSolution|check"|checkAnswer/);
  });
});

/** The share of a card preview's pixels that are ink or red, not the paper it is drawn on. */
async function inkShare(png: string) {
  const { data } = await sharp(Buffer.from(png.split(",")[1], "base64")).greyscale().raw().toBuffer({ resolveWithObject: true });
  return data.filter((grey) => grey < 150).length / data.length;
}

describe("the preview on a share card", () => {
  it.each(Object.keys(registry) as PuzzleTypeKey[])("draws %s's art, never a blank sheet", async (key) => {
    const payload = getPuzzleModule(key).schema.payloadSchema.parse(samplePayloads[key]);
    expect(await inkShare(puzzlePreviewPng(key, payload))).toBeGreaterThan(0.01);
  });

  it.each(Object.entries(scenes))("draws the engraving of %s, on a card within the size limit", async (sceneKey, { width, height }) => {
    const engraving = puzzlePreviewPng("spot-difference", { sceneKey, width, height });
    expect(await inkShare(engraving)).toBeGreaterThan(0.1);
    const png = await ogPng(createElement(PuzzleCard, { category: "Spot the difference", title: sceneKey, difficulty: 3, preview: engraving, seed: sceneKey }));
    expect(png.length).toBeLessThan(300 * 1024);
  });

  it("throws on a preview the rasteriser would draw blank", () => {
    const svg = (child: string, props: object) => createElement("svg", { viewBox: "0 0 1 1" }, createElement(child, props));
    expect(() => previewPng(svg("foreignObject", {}), 8, 6)).toThrow(/foreignObject/);
    expect(() => previewPng(svg("image", { href: "/spot-difference/room-12/original.webp" }), 8, 6)).toThrow(/cannot draw/);
    expect(() => previewPng(svg("image", { href: "/glyphs/none.svg" }), 8, 6)).toThrow(/ENOENT/);
  });
});
