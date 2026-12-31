import { hashSeed, mulberry32 } from "../../_shared/prng";
import { poseOfView, projectBox } from "../derive";
import { sceneOf } from "../plan";
import type { Content, Plan, Scene } from "../schema";
import { blocked, readsAsOne } from "./fairness";
import { drawLayout, type Layout, type RoomType } from "./layout";
import { candidates, type Judged, pickDifferences, planOf } from "./operators";
import { type Rule, ruleBroken } from "./rules";
import { verifyData } from "../verify";

/** Raised whenever the same seed would lay out another room. */
export const GENERATOR_VERSION = 1;

/** The draw a committed room came from: its seed, and which of its sets of differences passed the renders, with those they had turned down. */
export type Source = { room: RoomType; seed: string; count: number; version: number; draw: number; banned: readonly string[] };
export type Generated = { plan: Plan; scene: Scene; content: Content; differences: readonly Judged[] };
export type LayoutDraw = { layout: Layout; scene: Scene } | { rejected: Rule };

const streamOf = (room: RoomType, seed: string, use: string) => mulberry32(hashSeed(`${GENERATOR_VERSION}:${room}:${seed}:${use}`));

/** One seed's layout, kept or rejected by the rules, with the scene it makes before anything is changed. */
export function layoutOf(room: RoomType, seed: string): LayoutDraw {
  const layout = drawLayout(room, streamOf(room, seed, "layout"));
  const rejected = ruleBroken(layout);
  if (rejected) return { rejected };
  const scene = sceneOf(planOf(layout, []));
  return readsAsOne(layout, scene) ? { rejected: "two seats read as one" } : { layout, scene };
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

/** How many sets of differences are tried on one layout with two close views, and then as many again with a third allowed. */
const WITH_TWO = 400;
export const DRAWS = 2 * WITH_TWO;

export type ChangeDraw = { generated: Generated } | { rejected: string };

/** One draw of differences on a layout, laid out as a plan, its scene and its content, or why the data proof turned it down. */
export function changeRoom(key: string, room: RoomType, seed: string, { layout, scene }: { layout: Layout; scene: Scene }, count: number, draw: number, banned: ReadonlySet<string> = new Set()): ChangeDraw {
  const random = streamOf(room, seed, `differences-${draw}`);
  const differences = pickDifferences(layout, candidates(layout, scene, random), count, random, banned, draw < WITH_TWO ? 2 : 3);
  if (!differences) return { rejected: "too few differences fit" };
  const plan = planOf(layout, differences);
  const changed = sceneOf(plan);
  if (draw < WITH_TWO && changed.viewpoints.length > 3) return { rejected: "two close views do not give every difference its tap" };
  if (!closeViewsHold(changed, differences)) return { rejected: "a region runs behind a close view" };
  const content = { sceneKey: key, differences: differences.map(({ region, note }) => ({ region, note })) };
  try {
    verifyData(content, changed);
  } catch (error) {
    return { rejected: (error as Error).message };
  }
  if (blocked(layout, changed, differences)) return { rejected: "the back of something fills a close view" };
  return { generated: { plan, scene: changed, content, differences } };
}
