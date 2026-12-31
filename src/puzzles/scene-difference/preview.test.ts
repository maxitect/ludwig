import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { themeColors } from "@/config/theme-colors";
import { Preview } from "./preview";
import { stillPath } from "./scenes";
import { cardScenes } from "./scenes/all";
import { plans } from "./scenes/plans";

const payload = (sceneKey: string) => ({ puzzleId: "00000000-0000-4000-8000-000000000000", sceneKey, differenceCount: 5, plan: plans[sceneKey] });
const draw = (sceneKey: string, large?: boolean) =>
  renderToStaticMarkup(createElement(Preview, { payload: payload(sceneKey), large }));

/** `ludwig-red` within the few levels a 16-colour palette rounds to; anything else with colour in it is a stray. */
const RED = [1, 3, 5].map((at) => parseInt(themeColors["ludwig-red"].slice(at, at + 2), 16));
const isRed = (colour: number[]) => colour.every((value, i) => Math.abs(value - RED[i]) <= 12);
const isGrey = (colour: number[]) => Math.max(...colour) - Math.min(...colour) <= 14;

describe("a 3D scene's card", () => {
  it("is a still for every published scene", async () => {
    const files = readdirSync("content/scene-difference");
    const loaded = await Promise.all(files.map((file) => import(`../../../content/scene-difference/${file.replace(".ts", "")}.ts`)));
    const published = loaded.filter(({ meta }) => "publishedAt" in meta);
    expect(published.length).toBeGreaterThan(0);
    for (const { content } of published) {
      expect(cardScenes).toContain(content.sceneKey);
    }
    for (const key of cardScenes) {
      expect(draw(key)).toContain(stillPath(key, "thumb"));
      expect(draw(key, true)).toContain(stillPath(key, "sheet"));
      expect(existsSync(`public${stillPath(key, "thumb")}`)).toBe(true);
    }
  });

  it.each(cardScenes)("prints %s in ink, paper and one red", async (key) => {
    const { data, info } = await sharp(`public${stillPath(key, "sheet")}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const colours = new Set<string>();
    let reds = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      const colour = [data[i], data[i + 1], data[i + 2]];
      if (isRed(colour)) reds++;
      else if (!isGrey(colour)) colours.add(colour.join(" "));
    }
    expect([...colours]).toEqual([]);
    expect(reds / (info.width * info.height)).toBeGreaterThan(0.0005);
    expect(reds / (info.width * info.height)).toBeLessThan(0.02);
  });

  it("falls back to the elevation for a scene with no still", () => {
    expect(draw("fixture-box-room")).toContain("<rect");
    expect(draw("fixture-box-room")).not.toContain("<image");
  });

  it("is made from an original render only", () => {
    const script = readFileSync("scripts/dev/make-og.ts", "utf8");
    expect(script).toContain('"paper", "original"');
    expect(script).not.toContain('"altered"');
  });
});
