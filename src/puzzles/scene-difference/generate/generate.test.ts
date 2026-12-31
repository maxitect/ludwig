import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../_shared/prng";
import { boxOf, regionOf } from "../plan";
import { boxesOverlap } from "../regions";
import { type Placement, planSchema, sceneSchema } from "../schema";
import { verifyData } from "../verify";
import { hardness, roomDifficulty } from "./difficulty";
import { changeRoom, DRAWS, layoutOf } from "./generate";
import { drawLayout, type Layout, type Placed, type RoomType } from "./layout";
import { candidates, pickDifferences, planOf } from "./operators";
import { topsOf, tucked } from "./pieces";
import { ruleBroken } from "./rules";

const ROOMS: readonly RoomType[] = ["hotel-bedroom", "study", "parlour", "dining-room"];
const put = (piece: string, variant: string, [x, y, z]: [number, number, number], yaw = 0): Placement => ({ piece, variant, state: "rest", x, y, z, yaw });
const stood = (placement: Placement, more: Partial<Placed> = {}): Placed => ({ placement, where: "", ...more });

/** The first layout of a type the rules keep that has a draw of differences the data proof passes. */
function firstOf(room: RoomType, count: number) {
  for (let seed = 0; seed < 200; seed++) {
    const layout = layoutOf(room, String(seed));
    if ("rejected" in layout) continue;
    for (let draw = 0; draw < DRAWS; draw++) {
      const change = changeRoom("room", room, String(seed), layout, count, draw);
      if ("generated" in change) return { layout: layout.layout, seed: String(seed), draw, ...change.generated };
    }
  }
  throw new Error(`no ${room} in 200 seeds`);
}

describe.each(ROOMS)("a generated %s", (room) => {
  const { layout, scene, plan, content, differences, seed, draw } = firstOf(room, 5);

  it("is the same room and the same differences for the same seed", () => {
    const again = layoutOf(room, seed);
    if ("rejected" in again) throw new Error("the layout was rejected the second time");
    expect(again.layout).toEqual(layout);
    const change = changeRoom("room", room, seed, again, 5, draw);
    expect("generated" in change && change.generated.plan).toEqual(plan);
    expect("generated" in change && change.generated.content).toEqual(content);
  });

  it("is a plan and a scene of whole numbers the schemas and the data proof accept", () => {
    expect(planSchema.parse(plan)).toEqual(plan);
    expect(sceneSchema.parse(scene)).toEqual(scene);
    expect(() => verifyData(content, scene)).not.toThrow();
  });

  it("has at most four viewpoints, and at least four kinds of difference, each on its own thing", () => {
    expect(scene.viewpoints.length).toBeLessThanOrEqual(4);
    expect(new Set(differences.map(({ operator }) => operator)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(differences.map(({ target }) => target)).size).toBe(5);
  });

  it("stands everything it puts on a top within that top", () => {
    for (const { placement, slide } of layout.sets) {
      if (!slide) continue;
      const { min, max } = boxOf(placement);
      expect(min.x).toBeGreaterThanOrEqual(slide.x1 - 40);
      expect(max.x).toBeLessThanOrEqual(slide.x2 + 40);
      expect(min.z).toBeGreaterThanOrEqual(slide.z1 - 40);
      expect(max.z).toBeLessThanOrEqual(slide.z2 + 40);
    }
  });
});

/** A bare parlour that breaks no rule: a hearth, a door, a window, a chair facing the fire, and ten candles on the mantel. */
const room = (...more: Placed[]): Layout => ({
  room: "parlour",
  width: 5400,
  depth: 6000,
  trim: "plain",
  sets: [
    stood(put("hearth", "plaster", [0, 0, -2400])),
    stood(put("door", "plain", [-2700, 0, 1900], 90)),
    stood(put("window", "pair", [2700, 0, -1000], -90)),
    stood(put("barrel-chair", "wool", [0, 0, 0], 180)),
    ...Array.from({ length: 10 }, (_, i) => stood(put("candle", "ivory", [-900 + i * 200, 1310, -1910]), { on: 0 })),
    ...more,
  ],
});

describe("ruleBroken", () => {
  it("keeps a room that breaks none", () => {
    expect(ruleBroken(room())).toBeNull();
  });

  it.each<[string, Placed]>([
    ["collision", stood(put("footstool", "wool", [200, 0, 200]))],
    ["outside", stood(put("cabinet", "two-door", [2600, 0, 400]))],
    ["fire blocked", stood(put("chest", "five-drawer", [0, 0, -1400]))],
    ["window blocked", stood(put("bookcase", "narrow", [2650, 0, -1000], -90))],
    ["seat turned away", stood(put("settee", "wool", [1500, 0, 300], 0))],
    ["crowds the camera", stood(put("floor-lamp", "square", [1500, 0, 1400]))],
  ])("rejects a room with a %s", (rule, thing) => {
    expect(ruleBroken(room(thing))).toBe(rule);
  });

  it("rejects a room with less than 700 mm to pass to the bed, and keeps it with more", () => {
    // Window seats in a row across the room: two leave a way round their ends, three and a chest do not.
    const bed = stood(put("bed", "single", [-2674, 0, -800], 90));
    const across = (from: number) => [0, 1, 2].map((i) => stood(put("window-seat", "short", [from + i * 1400, 0, 500])));
    expect(ruleBroken(room(bed, ...across(-1200).slice(0, 2)))).toBeNull();
    expect(ruleBroken(room(bed, ...across(-2010)))).toBe("outside");
    expect(ruleBroken(room(bed, ...across(-1990), stood(put("chest", "five-drawer", [2000, 0, 500]))))).toBe("walkway");
  });

  it("rejects a bare room", () => {
    const bare = room();
    expect(ruleBroken({ ...bare, sets: bare.sets.slice(0, 8) })).toBe("bare");
  });
});

describe("the clocks in a room", () => {
  it.each(ROOMS)("all tell one hour, in every %s of 200", (type) => {
    let several = 0;
    for (let seed = 0; seed < 200; seed++) {
      const { sets } = drawLayout(type, mulberry32(seed));
      const hours = sets.flatMap(({ placement: { piece, variant } }) => (piece === "tall-clock" || piece === "mantel-clock" ? [variant] : []));
      if (hours.length > 1) several += 1;
      expect(new Set(hours).size).toBeLessThanOrEqual(1);
    }
    if (type !== "hotel-bedroom") expect(several).toBeGreaterThan(0);
  });
});

describe("a chair at the dining table", () => {
  const table = put("dining-table", "six", [0, 0, -400], 90);
  const chair = put("slat-chair", "leather", [620, 0, -400], -90);

  it("goes under it, but not through it", () => {
    expect(tucked(chair, table)).toBe(true);
    expect(tucked(table, chair)).toBe(true);
    expect(tucked({ ...chair, x: 480 }, table)).toBe(false);
    expect(ruleBroken(room(stood(table), stood({ ...chair, x: 480 })))).toBe("collision");
  });

  it("does not excuse any other thing", () => {
    expect(tucked(put("easy-chair", "wool", [620, 0, -400]), table)).toBe(false);
    expect(tucked(chair, put("desk", "pedestal", [600, 0, -400]))).toBe(false);
  });
});

describe("the operators", () => {
  const first = firstOf("parlour", 5);
  const { layout, scene } = first;
  const all = candidates(layout, scene, () => 0.4);

  it("never touch a lamp, the hearth, the window or the door", () => {
    const changed = new Set(all.map(({ target }) => layout.sets[target].placement.piece));
    expect(changed.size).toBeGreaterThan(3);
    for (const piece of ["hearth", "window", "door", "floor-lamp", "small-lamp"]) expect(changed.has(piece)).toBe(false);
  });

  it("change a thing's place, turn or state, and never its variant or height", () => {
    for (const { change: { before, after }, operator } of all) {
      if (!before || !after) {
        expect(operator === "remove" ? after : before).toBeNull();
        continue;
      }
      expect({ ...after, x: before.x, yaw: before.yaw, state: before.state }).toEqual(before);
      if (operator === "slide") expect(after.x).not.toBe(before.x);
      if (operator === "turn") expect(after.yaw).not.toBe(before.yaw);
      if (["state", "count", "tilt"].includes(operator)) expect(after.state).not.toBe("rest");
    }
  });

  it("give each difference the region its plan derives, and a sentence", () => {
    for (const { change, region, note } of all) {
      expect(region).toEqual(regionOf(layout, change));
      expect(note).toMatch(/^[A-Z][^{}_]*\.$/);
    }
  });

  it("are picked apart in the room, and never one that is banned", () => {
    const [{ target, operator }] = first.differences;
    let picks = 0;
    for (let i = 0; i < 60; i++) {
      let step = i;
      const picked = pickDifferences(layout, all, 4, () => ((step += 7) % 97) / 97, new Set([`${target}:${operator}`]));
      if (!picked) continue;
      picks += 1;
      for (const [a, one] of picked.entries()) for (const other of picked.slice(a + 1)) expect(boxesOverlap(one.region, other.region)).toBe(false);
      expect(picked.some((one) => one.target === target && one.operator === operator)).toBe(false);
      const plan = planOf(layout, picked);
      expect(plan.pieces.length + plan.changes.length).toBe(layout.sets.length);
    }
    expect(picks).toBeGreaterThan(0);
  });
});

describe("tops", () => {
  it.each([["cabinet", "two-door"], ["cabinet", "three-door"], ["chest", "five-drawer"], ["desk", "pedestal"], ["low-table", "long"], ["low-table", "square"], ["side-table", "square"], ["night-table", "one-drawer"], ["bookcase", "low"], ["wall-shelf", "medium"], ["dining-table", "six"], ["dining-table", "four"]])("lie on a %s (%s), as high as its box", (piece, variant) => {
    const { min, max } = boxOf(put(piece, variant, [0, 0, 0]));
    const [top] = topsOf(piece, variant);
    expect(top.y).toBe(max.y);
    expect([top.x1 >= min.x, top.x2 <= max.x, top.z1 >= min.z, top.z2 <= max.z]).toEqual([true, true, true, true]);
  });
});

describe("difficulty", () => {
  it("puts a small faint tilt above a large stark removal", () => {
    expect(hardness("tilt", { area: 120, contrast: 0.2 })).toBeGreaterThan(hardness("remove", { area: 3000, contrast: 0.5 }));
    expect(hardness("remove", { area: 4000, contrast: 0.5 })).toBeCloseTo(0);
  });

  it("grades a room by its three hardest differences", () => {
    expect(roomDifficulty([0.8, 0.8, 0.8, 0.1, 0.1])).toBe(5);
    expect(roomDifficulty([0.1, 0.1, 0.1])).toBe(2);
  });
});
