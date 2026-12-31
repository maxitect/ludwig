import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { hashSeed, mulberry32 } from "../../_shared/prng";
import { content as room12 } from "../../../../content/scene-difference/room-12-3d";
import { regionOf, sceneOf } from "../plan";
import type { Placement, PlanChange } from "../schema";
import { renderPath } from "../scenes";
import { scenes } from "../scenes/all";
import type { Luminance } from "../verify";
import { blocked, cutThings, LEAST_SEEN, PHONE_PANE, pixelsSeen, readsAsOne, tapView } from "./fairness";
import { layoutOf } from "./generate";
import { drawLayout, type Layout } from "./layout";
import { type Candidate, planOf } from "./operators";

async function onPhone(file: string): Promise<Luminance> {
  const { data, info } = await sharp(file).greyscale().resize(PHONE_PANE).raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}
const fixture = (view: string, version: string) => onPhone(path.join(import.meta.dirname, "fixtures", `study-26-${view}-${version}.webp`));

/**
 * The study T329's art director turned down, seed 26, with the five differences it had: the gap in the low bookcase could
 * not be seen in the view that gave it its tap, and the back of the easy chair filled that view.
 */
function study26() {
  const drawn = layoutOf("study", "26");
  if ("rejected" in drawn) throw new Error(drawn.rejected);
  const { layout } = drawn;
  const thing = (piece: string, x: number) => layout.sets.findIndex(({ placement }) => placement.piece === piece && placement.x === x);
  const change = (piece: string, x: number, to: Partial<Placement> | "gone" | "new"): Candidate => {
    const target = thing(piece, x);
    const { placement } = layout.sets[target];
    const made: PlanChange = to === "new" ? { before: null, after: placement } : { before: placement, after: to === "gone" ? null : { ...placement, ...to } };
    return { target, operator: "state", change: made, region: regionOf(layout, made), note: piece };
  };
  const differences = [
    change("easy-chair", -1150, { yaw: 148 }),
    change("bookcase", -2664, { state: "gap" }),
    change("mantel-clock", 2225, "gone"),
    change("book-pile", -2507, "new"),
    change("slat-chair", -60, { x: 310 }),
  ];
  return { layout, differences, scene: sceneOf(planOf(layout, differences)) };
}

describe("a difference shows in the view that gives it its tap", () => {
  it("turns down the study's gap in the bookcase: seen from the opening view, and not at all in its close view", async () => {
    const { scene, differences } = study26();
    const { region } = differences[1];
    const view = tapView(scene, region);
    expect(view.key).toBe("left");
    const opening = pixelsSeen(scene, scene.viewpoints[0], region, await fixture("opening", "original"), await fixture("opening", "altered"));
    expect(opening).toBeGreaterThan(LEAST_SEEN);
    const close = pixelsSeen(scene, view, region, await fixture("left", "original"), await fixture("left", "altered"));
    expect(close).toBe(0);
    // The pile of books on the same case shows in the same pair.
    expect(pixelsSeen(scene, view, differences[3].region, await fixture("left", "original"), await fixture("left", "altered"))).toBeGreaterThan(LEAST_SEEN);
  });

  it("allows nothing fainter than Room 12's candle", async () => {
    const scene = scenes["room-12"];
    const seen = await Promise.all(
      room12.differences.map(async ({ region }) => {
        const [original, altered] = await Promise.all((["original", "altered"] as const).map((version) => onPhone(`public${renderPath("room-12", "opening", "paper", version)}`)));
        return pixelsSeen(scene, scene.viewpoints[0], region, original, altered);
      }),
    );
    expect(Math.min(...seen)).toBe(LEAST_SEEN);
    expect(seen.indexOf(Math.min(...seen))).toBe(2);
  });
});

describe("no close view is filled by the back of a chair", () => {
  it("turns down the study whose left view is filled by one", () => {
    const { layout, scene, differences } = study26();
    const left = scene.viewpoints.find(({ key }) => key === "left")!;
    expect(cutThings(layout, scene, left, differences).toSorted((a, b) => b.share - a.share)[0].piece).toBe("easy-chair");
    expect(blocked(layout, scene, differences)).toBe(true);
  });

  it("keeps the same study with the chair out of the way", () => {
    const { layout, scene, differences } = study26();
    const clear: Layout = { ...layout, sets: layout.sets.map((set) => (set.placement.piece === "easy-chair" ? { ...set, placement: { ...set.placement, x: 1200 } } : set)) };
    expect(blocked(clear, scene, differences.slice(1))).toBe(false);
  });
});

describe("the footstool and the desk's chair", () => {
  it("turns down a study whose stool stands where the chair's seat would be, and keeps it with the stool aside", () => {
    // Seed 179: from the opening view the two were one squat chair, and the chair was one of the differences.
    expect(layoutOf("study", "179")).toEqual({ rejected: "two seats read as one" });
    const layout = drawLayout("study", mulberry32(hashSeed("1:study:179:layout")));
    const scene = sceneOf(planOf(layout, []));
    expect(readsAsOne(layout, scene)).toBe(true);
    const aside: Layout = { ...layout, sets: layout.sets.map((set) => (set.placement.piece === "footstool" ? { ...set, placement: { ...set.placement, x: set.placement.x - 700 } } : set)) };
    expect(readsAsOne(aside, scene)).toBe(false);
  });
});
