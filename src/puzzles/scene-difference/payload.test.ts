import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Content } from "./schema";
import { payloadSchema } from "./schema";
import { offlinePictures } from "../offline-pictures";
import { sceneFor } from "./scenes";
import { scenes } from "./scenes/all";
import { plans } from "./scenes/plans";

const contents = await Promise.all(
  readdirSync("content/scene-difference").map(async (file) => ((await import(`../../../content/scene-difference/${file.replace(".ts", "")}.ts`)) as { content: Content }).content),
);
const [key, plan] = Object.entries(plans)[0];
const { region, note } = contents.find(({ sceneKey }) => sceneKey === key)!.differences[0];
const payload = { puzzleId: "00000000-0000-4000-8000-000000000000", sceneKey: key, differenceCount: 6, plan };

describe("a generated room's payload", () => {
  it("carries its plan, and is a payload without one too", () => {
    expect(payloadSchema.parse(payload)).toEqual(payload);
    expect(payloadSchema.safeParse({ ...payload, plan: undefined }).success).toBe(true);
  });

  it.each([
    ["a region", { region }],
    ["a note", { note }],
    ["the differences", { differences: [{ region, note }] }],
  ])("is refused with %s in it, in the plan, or in one of its changes or pieces", (_, extra) => {
    expect(payloadSchema.safeParse({ ...payload, ...extra }).success).toBe(false);
    expect(payloadSchema.safeParse({ ...payload, plan: { ...plan, ...extra } }).success).toBe(false);
    expect(payloadSchema.safeParse({ ...payload, plan: { ...plan, changes: plan.changes.map((change) => ({ ...change, ...extra })) } }).success).toBe(false);
    expect(payloadSchema.safeParse({ ...payload, plan: { ...plan, pieces: plan.pieces.map((piece) => ({ ...piece, ...extra })) } }).success).toBe(false);
  });

  it("is all the page needs to work out the scene the server proved", () => {
    for (const [sceneKey, plan] of Object.entries(plans)) expect(sceneFor({ sceneKey, plan })).toEqual(scenes[sceneKey]);
    expect(sceneFor({ sceneKey: key })).toBeUndefined();
  });

  it("lists every render of the room for the copy kept offline", () => {
    for (const [sceneKey, plan] of Object.entries(plans)) {
      const pictures = offlinePictures("scene-difference", { ...payload, sceneKey, plan });
      expect(pictures).toHaveLength(scenes[sceneKey].viewpoints.length * 4);
      for (const picture of pictures) expect(existsSync(`public${picture}`), picture).toBe(true);
    }
  });
});

/** What the repository takes on for good with each room. */
describe("a generated room's renders", () => {
  const RENDER = 150 * 1024;
  const ROOM = 1.5 * 1024 * 1024;
  it.each(Object.keys(plans))("%s keeps to 150 KB a render and 1.5 MB in all", (sceneKey) => {
    const folder = `public/scene-difference/${sceneKey}`;
    const sizes = readdirSync(folder).filter((file) => /-(original|altered)\.webp$/.test(file)).map((file) => statSync(path.join(folder, file)).size);
    expect(sizes).toHaveLength(scenes[sceneKey].viewpoints.length * 4);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(RENDER);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThanOrEqual(ROOM);
  });
});

/** The files a module reaches by its own relative and `@/` imports, itself among them; a type-only import reaches nothing. */
function reached(entry: string) {
  const files = new Set([entry]);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    // The page sends for a server action, and is not sent it.
    if (text.startsWith('"use server"')) continue;
    for (const [, from, lazy] of text.matchAll(/^(?:import|export)(?!\s+type\b)[^;]*?from "([^"]+)";|import\("([^"]+)"\)/gm)) {
      const source = from ?? lazy;
      if (!source.startsWith(".") && !source.startsWith("@/")) continue;
      const base = source.startsWith("@/") ? path.join("src", source.slice(2)) : path.join(path.dirname(file), source);
      const found = [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")].find((candidate) => existsSync(candidate));
      if (found) files.add(found);
    }
  }
  return files;
}

describe("the page's JavaScript", () => {
  const PLANS = "src/puzzles/scene-difference/scenes/plans.ts";

  it("reaches no plan from the solver, the live canvas, the card or the render route's canvas", () => {
    for (const entry of ["src/puzzles/scene-difference/solver.tsx", "src/puzzles/scene-difference/live-canvas.tsx", "src/puzzles/scene-difference/preview.tsx", "src/app/dev/scene-difference/render-stage.tsx", "src/app/dev/scene-difference/render-canvas.tsx"]) {
      const files = reached(entry);
      expect(files.size, entry).toBeGreaterThan(1);
      expect(files, entry).not.toContain(PLANS);
    }
    expect(reached("src/puzzles/scene-difference/load.ts")).toContain(PLANS);
  });
});
