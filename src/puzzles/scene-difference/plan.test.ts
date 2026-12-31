import { describe, expect, it } from "vitest";
import { poseOfView, projectBox } from "./derive";
import { boxOf, changeBoxes, regionOf, sceneOf, tapSize } from "./plan";
import { boxContains, boxesOverlap } from "./regions";
import { type Placement, type Plan, planSchema, sceneSchema } from "./schema";

const put = (piece: string, variant: string, [x, y, z]: [number, number, number], yaw = 0, state = "rest"): Placement => ({ piece, variant, state, x, y, z, yaw });
const box = (min: [number, number, number], max: [number, number, number]) => ({
  min: { x: min[0], y: min[1], z: min[2] },
  max: { x: max[0], y: max[1], z: max[2] },
});

const candle = put("candle", "ivory", [-600, 1310, -1910]);
const table = put("low-table", "square", [100, 0, -600]);
const stool = put("footstool", "wool", [900, 0, 200]);
const plan: Plan = {
  room: "parlour",
  width: 5400,
  depth: 6000,
  trim: "plain",
  pieces: [put("hearth", "plaster", [0, 0, -2400]), put("window", "pair", [2700, 0, -1000], -90), put("rug", "large", [0, 0, -400]), table],
  changes: [
    { before: candle, after: { ...candle, state: "burnt" } },
    { before: stool, after: { ...stool, x: 1300 } },
    { before: put("cup", "ivory", [0, 360, -500]), after: null },
  ],
};

describe("boxOf", () => {
  it("stands a piece's box where it is placed", () => {
    expect(boxOf(table)).toEqual(box([-280, 0, -910], [480, 360, -290]));
  });

  it("turns the box with a quarter turn: what faced +z faces +x", () => {
    // A two-door cabinet, 1,100 wide and 428 deep with its back at z = 0, against the left wall.
    expect(boxOf(put("cabinet", "two-door", [-2700, 0, -500], 90))).toEqual(box([-2700, 0, -1050], [-2272, 750, 50]));
  });

  it("grows by what a state puts outside it", () => {
    const chest = put("chest", "five-drawer", [0, 0, 0]);
    expect(boxOf({ ...chest, state: "drawer-open" }).max.z).toBeGreaterThan(boxOf(chest).max.z);
  });
});

describe("changeBoxes", () => {
  it("is the part a state alters when the piece stays where it is", () => {
    const { before, after } = changeBoxes(plan.changes[0]);
    expect(before).toEqual(after);
    expect(before).toEqual(box([-628, 1345, -1938], [-572, 1645, -1882]));
  });

  it("is the whole piece in each place when it moves, and null where it is absent", () => {
    expect(changeBoxes(plan.changes[1])).toEqual({ before: box([660, 0, 20], [1140, 380, 380]), after: box([1060, 0, 20], [1540, 380, 380]) });
    expect(changeBoxes(plan.changes[2]).after).toBeNull();
  });
});

describe("regionOf", () => {
  it("holds both boxes and the shadow the key light throws half a height back", () => {
    const region = regionOf(plan, plan.changes[1]);
    expect(boxContains(region, box([660, 0, 20 - 190], [1540, 380, 380]))).toBe(true);
    expect(region).toEqual(box([634, 0, 20 - 190 - 26], [1566, 406, 406]));
  });

  it("throws a hung thing's shadow down its wall, twice what it stands off", () => {
    const picture = put("picture", "hill", [0, 1600, -2400]);
    const region = regionOf(plan, { before: picture, after: null });
    expect(region.min.y).toBe(1340 - 26 - 50);
    expect(region.min.z).toBe(-2400);
  });

  it("stays inside the room", () => {
    const region = regionOf(plan, { before: put("candle", "ivory", [2690, 0, -2350]), after: null });
    expect(boxContains(sceneOf(plan).bounds, region)).toBe(true);
  });
});

describe("sceneOf", () => {
  const scene = sceneOf(plan);

  it("passes the schemas the scenes are held to", () => {
    expect(planSchema.parse(plan)).toEqual(plan);
    expect(sceneSchema.parse(scene)).toEqual(scene);
  });

  it("gives the boxes of the fixtures, a piece that only changes state among them, and of the changes", () => {
    expect(scene.fixtures.map(({ key }) => key)).toEqual(["hearth-1", "window-2", "rug-3", "low-table-4", "candle-5"]);
    expect(scene.fixtures[3].box).toEqual(boxOf(table));
    expect(scene.changes.map(({ key }) => key)).toEqual(["candle-1", "footstool-2", "cup-3"]);
    expect(scene.changes[1]).toMatchObject(changeBoxes(plan.changes[1]));
  });

  it("keeps the free air clear of everything that stands in the room, with the opening camera in it", () => {
    const solids = [...scene.fixtures.filter(({ key }) => !/^(rug|window)/.test(key)).map(({ box }) => box), ...scene.changes.flatMap(({ before, after }) => [before, after].flatMap((one) => one ?? []))];
    for (const solid of solids) expect(boxesOverlap(scene.freeAir, solid)).toBe(false);
    const { position } = scene.viewpoints[0];
    expect(boxContains(scene.freeAir, { min: position, max: position })).toBe(true);
  });

  it("chooses three viewpoints at most, and frames each small region a tap wide in one of the close ones", () => {
    expect(scene.viewpoints.map(({ key }) => key)).toEqual(["opening", "left", "right"]);
    for (const change of plan.changes) {
      const region = regionOf(plan, change);
      expect(Math.max(...scene.viewpoints.map((view) => tapSize(scene, view, region)))).toBeGreaterThanOrEqual(44);
      expect(projectBox(scene, poseOfView(scene.viewpoints[0]), region)).not.toBeNull();
    }
  });

  it("refuses a piece, a variant or a state the kit does not have", () => {
    const bad = { ...plan, pieces: [put("sofa", "large", [0, 0, 0])] };
    expect(planSchema.safeParse(bad).success).toBe(false);
    expect(planSchema.safeParse({ ...plan, pieces: [{ ...table, x: 0.5 }] }).success).toBe(false);
  });
});
