import { appendFile, cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content as fixture } from "../../../content/scene-difference/fixture-box-room";
import { content as parlour } from "../../../content/scene-difference/the-morning-room";
import { content as room12 } from "../../../content/scene-difference/room-12-3d";
import { poseOfView, projectBox } from "./derive";
import type { Box, Content, Scene } from "./schema";
import { scenes } from "./scenes/all";
import { hashFile, sceneHash, verifyData, verifyFresh, verifyRenders, verifySceneDifference, type Luminance } from "./verify";

const scene = scenes[fixture.sceneKey];
const box = (min: [number, number, number], max: [number, number, number]): Box => ({
  min: { x: min[0], y: min[1], z: min[2] },
  max: { x: max[0], y: max[1], z: max[2] },
});
const withChanges = (changes: Scene["changes"]): Scene => ({ ...scene, changes });
const withRegions = (regions: Box[]): Content => ({
  ...fixture,
  differences: regions.map((region, i) => ({ region, note: `note ${i}` })),
});

describe("the test room", () => {
  it("passes on the data, the renders and the hash, with exactly three differences", async () => {
    expect(fixture.differences).toHaveLength(3);
    await expect(verifySceneDifference(fixture)).resolves.toBeUndefined();
  });
});

describe("verifyData", () => {
  it("fails a change outside every region", () => {
    const stray = { key: "stool", before: box([1800, 0, 1000], [2000, 400, 1200]), after: null };
    expect(() => verifyData(fixture, withChanges([...scene.changes, stray]))).toThrow(
      /change "stool" lies inside no region/,
    );
  });

  it("fails a region with no change", () => {
    const empty = box([1700, 0, 500], [2100, 400, 900]);
    expect(() => verifyData(withRegions([...fixture.differences.map(({ region }) => region), empty]), scene)).toThrow(
      /difference 3 holds 0 changes/,
    );
  });

  it("fails overlapping regions", () => {
    const [crate, post, table] = fixture.differences.map(({ region }) => region);
    const overlapping = { ...table, min: { ...table.min, x: -900 } };
    expect(() => verifyData(withRegions([crate, post, overlapping]), scene)).toThrow(/differences 1 and 2 overlap/);
  });

  it("fails a moved thing whose before box lies outside its region", () => {
    const changes = scene.changes.map((change) =>
      change.key === "crate" ? { ...change, before: box([300, 0, -950], [600, 300, -650]) } : change,
    );
    expect(() => verifyData(fixture, withChanges(changes))).toThrow(/change "crate" lies inside no region/);
  });

  it("fails regions whose projections overlap from the opening view", () => {
    // A region hanging in the air in front of the table, on the camera's line to the box on the table.
    const front = box([-150, 950, -300], [150, 1150, -100]);
    const regions = [...fixture.differences.map(({ region }) => region), front];
    const opening = poseOfView(scene.viewpoints[0]);
    const [table, inFront] = [projectBox(scene, opening, regions[2])!, projectBox(scene, opening, front)!];
    expect(inFront.y + inFront.height).toBeGreaterThan(table.y);
    expect(inFront.y).toBeLessThan(table.y + table.height);
    const changes = [...scene.changes, { key: "lamp", before: box([-100, 1000, -280], [100, 1100, -150]), after: null }];
    expect(() => verifyData(withRegions(regions), withChanges(changes))).toThrow(
      /differences 2 and 3 overlap from the opening view/,
    );
  });
});

describe("verifyRenders", () => {
  const WIDTH = 256;
  const HEIGHT = 192;
  const blank = (): Luminance => ({ data: new Uint8Array(WIDTH * HEIGHT), width: WIDTH, height: HEIGHT });
  const opening = poseOfView(scene.viewpoints[0]);
  const paintRegion = (image: Luminance, region: Box) => {
    const rect = projectBox(scene, opening, region)!;
    const cx = Math.round((rect.x + rect.width / 2) * WIDTH);
    const cy = Math.round((rect.y + rect.height / 2) * HEIGHT);
    paint(image, cx - 6, cy - 6, 12, 12);
  };
  const paint = (image: Luminance, x: number, y: number, width: number, height: number) => {
    for (let row = y; row < y + height; row++) image.data.fill(255, row * WIDTH + x, row * WIDTH + x + width);
  };
  const pair = (altered: Luminance) => [{ viewpoint: "opening", theme: "paper" as const, original: blank(), altered }];
  const regions = fixture.differences.map(({ region }) => region);

  it("passes a change in every region", () => {
    const altered = blank();
    for (const region of regions) paintRegion(altered, region);
    expect(() => verifyRenders(fixture, scene, pair(altered))).not.toThrow();
  });

  it("fails a render cluster outside every region", () => {
    const altered = blank();
    for (const region of regions) paintRegion(altered, region);
    paint(altered, 8, 8, 16, 16);
    expect(() => verifyRenders(fixture, scene, pair(altered))).toThrow(
      /opening paper renders differ at x 8, y 8 .* outside every region/,
    );
  });

  it("fails a region that shows no change from the opening view", () => {
    const altered = blank();
    paintRegion(altered, regions[0]);
    expect(() => verifyRenders(fixture, scene, pair(altered))).toThrow(/difference 1 shows no change/);
  });
});

describe("verifyFresh", () => {
  let publicRoot: string;
  const sceneRoot = path.join(process.cwd(), "src", "puzzles", "scene-difference", "scenes");

  beforeAll(async () => {
    publicRoot = await mkdtemp(path.join(os.tmpdir(), "scene-difference-"));
    await mkdir(path.dirname(hashFile(publicRoot, fixture.sceneKey)), { recursive: true });
  });
  afterAll(() => rm(publicRoot, { recursive: true, force: true }));

  it("passes the hash the render script writes", async () => {
    await writeFile(hashFile(publicRoot, fixture.sceneKey), JSON.stringify({ hash: await sceneHash(sceneRoot, fixture) }));
    await expect(verifyFresh(fixture, sceneRoot, publicRoot)).resolves.toBeUndefined();
  });

  it("fails a stale hash: the content changed since the renders", async () => {
    await writeFile(hashFile(publicRoot, fixture.sceneKey), JSON.stringify({ hash: await sceneHash(sceneRoot, fixture) }));
    const moved = withRegions(fixture.differences.map(({ region }) => ({ ...region, max: { ...region.max, y: region.max.y + 1 } })));
    await expect(verifyFresh(moved, sceneRoot, publicRoot)).rejects.toThrow(/stale: run `pnpm scenes:render`/);
  });

  it.each([
    ["a kit file", path.join("kit", "furniture.ts"), [true, true]],
    ["the derivation of a plan's scene", "plan.ts", [true, false]],
  ])("goes stale when %s changes, for the rooms drawn from it", async (_, file, [generatedStale, room12Stale]) => {
    const copy = path.join(publicRoot, "copy", path.basename(file));
    await cp(path.join(sceneRoot, ".."), copy, { recursive: true });
    const hashes = () => Promise.all([parlour, room12].map((content) => sceneHash(path.join(copy, "scenes"), content)));
    const [generated, room] = await hashes();
    await appendFile(path.join(copy, file), "// changed\n");
    const [generatedAfter, roomAfter] = await hashes();
    expect([generatedAfter !== generated, roomAfter !== room]).toEqual([generatedStale, room12Stale]);
  });
});
