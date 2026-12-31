import { BLOCK, changedBlocks } from "../../_shared/pixel-diff";
import { poseOfView, projectBox } from "../derive";
import type { Box, Scene } from "../schema";
import type { Luminance } from "../verify";
import type { Operator } from "./operators";

/** How readily each operator is noticed for the same drawing of ink, 0 to 1: a thing gone leaves a hole, a tilt leaves everything in its place. */
const NOTICED: Readonly<Record<Operator, number>> = { remove: 1, add: 1, slide: 0.6, turn: 0.45, state: 0.5, count: 0.35, tilt: 0.25 };
const PHONE_PANE = 358;
/** Changed areas on the phone pane, in square pixels, that are as hard and as easy as area makes a difference. */
const [LEAST, MOST] = [60, 4000];

const share = (value: number) => Math.min(1, Math.max(0, value));

/** What a difference changes from the opening view: its area on a 358 px pane in square pixels, and its mean change in tone, 0 to 1. */
export function changeSeen(scene: Scene, region: Box, original: Luminance, altered: Luminance) {
  const rect = projectBox(scene, poseOfView(scene.viewpoints[0]), region);
  if (!rect) return { area: 0, contrast: 0 };
  const { width, height } = original;
  const { columns, changed } = changedBlocks(original.data, altered.data, width, height);
  let blocks = 0;
  let difference = 0;
  changed.forEach((on, i) => {
    const [column, row] = [i % columns, Math.floor(i / columns)];
    const [x, y] = [((column + 0.5) * BLOCK) / width, ((row + 0.5) * BLOCK) / height];
    if (!on || x < rect.x || y < rect.y || x > rect.x + rect.width || y > rect.y + rect.height) return;
    blocks += 1;
    for (let dy = 0; dy < BLOCK; dy++) {
      for (let dx = 0; dx < BLOCK; dx++) {
        const at = (row * BLOCK + dy) * width + column * BLOCK + dx;
        difference += Math.abs((original.data[at] ?? 0) - (altered.data[at] ?? 0));
      }
    }
  });
  return { area: blocks * ((BLOCK * PHONE_PANE) / width) ** 2, contrast: blocks ? difference / (blocks * BLOCK ** 2 * 255) : 0 };
}

/** How hard a difference is to find, 0 to 1: half its area, on a log scale, a quarter its contrast and a quarter its operator. */
export function hardness(operator: Operator, { area, contrast }: { area: number; contrast: number }) {
  const size = area ? share(Math.log(area / LEAST) / Math.log(MOST / LEAST)) : 0;
  return 1 - (0.5 * size + 0.25 * share(contrast / 0.5) + 0.25 * NOTICED[operator]);
}

/** A room's difficulty, 1 to 5: how hard its three hardest differences are, as it is solved only when they are found. */
export function roomDifficulty(hardnesses: readonly number[]) {
  const hardest = hardnesses.toSorted((a, b) => b - a).slice(0, 3);
  const mean = hardest.reduce((sum, value) => sum + value, 0) / hardest.length;
  return Math.min(5, Math.max(1, Math.round(1 + mean * 5))) as 1 | 2 | 3 | 4 | 5;
}
