import { hashSeed, mulberry32 } from "../../_shared/prng";
import { poseOfView, projectBox } from "../derive";
import { sceneOf } from "../plan";
import type { Content, Plan, Scene } from "../schema";
import { drawLayout, type Layout, type RoomType } from "./layout";
import { candidates, type Judged, pickDifferences, planOf } from "./operators";
import { type Rule, ruleBroken } from "./rules";
import { verifyData } from "../verify";

/** Raised whenever the same seed would lay out another room. */
export const GENERATOR_VERSION = 1;

export type Generated = { plan: Plan; scene: Scene; content: Content; differences: readonly Judged[] };
export type LayoutDraw = { layout: Layout; scene: Scene } | { rejected: Rule };

const streamOf = (room: RoomType, seed: string, use: string) => mulberry32(hashSeed(`${GENERATOR_VERSION}:${room}:${seed}:${use}`));

/** One seed's layout, kept or rejected by the rules, with the scene it makes before anything is changed. */
export function layoutOf(room: RoomType, seed: string): LayoutDraw {
  const layout = drawLayout(room, streamOf(room, seed, "layout"));
  const rejected = ruleBroken(layout);
  if (rejected) return { rejected };
  return { layout, scene: sceneOf(planOf(layout, [])) };
}

/** Every close view shows each region whole or not at all: one that runs behind the lens cannot be projected. */
function closeViewsHold(scene: Scene, differences: readonly Judged[]) {
  return scene.viewpoints.slice(1).every((view) => {
    const pose = poseOfView(view);
    return differences.every(({ region }) => {
      if (projectBox(scene, pose, region)) return true;
      const { position, forward } = pose;
      const depths = [region.min.x, region.max.x].flatMap((x) => [region.min.y, region.max.y].flatMap((y) => [region.min.z, region.max.z].map((z) => (x - position.x) * forward.x + (y - position.y) * forward.y + (z - position.z) * forward.z)));
      return Math.max(...depths) <= 0;
    });
  });
}

/** How many sets of differences are tried on one layout before it is given up. */
export const DRAWS = 400;

export type ChangeDraw = { generated: Generated } | { rejected: string };

/** One draw of differences on a layout, laid out as a plan, its scene and its content, or why the data proof turned it down. */
export function changeRoom(key: string, room: RoomType, seed: string, { layout, scene }: { layout: Layout; scene: Scene }, count: number, draw: number, banned: ReadonlySet<string> = new Set()): ChangeDraw {
  const random = streamOf(room, seed, `differences-${draw}`);
  const differences = pickDifferences(layout, candidates(layout, scene, random), count, random, banned);
  if (!differences) return { rejected: "too few differences fit" };
  const plan = planOf(layout, differences);
  const changed = sceneOf(plan);
  if (!closeViewsHold(changed, differences)) return { rejected: "a region runs behind a close view" };
  const content = { sceneKey: key, differences: differences.map(({ region, note }) => ({ region, note })) };
  try {
    verifyData(content, changed);
  } catch (error) {
    return { rejected: (error as Error).message };
  }
  return { generated: { plan, scene: changed, content, differences } };
}
