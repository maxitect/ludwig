import { poseOfView, projectBox, rayThrough } from "../derive";
import { boxOf, tapSize } from "../plan";
import { entry } from "../regions";
import type { Box, Scene, Viewpoint } from "../schema";
import type { Luminance } from "../verify";
import type { Layout } from "./layout";
import type { Candidate } from "./operators";

/** The narrowest phone pane, in CSS pixels: what a difference shows is counted on a render shrunk to it. */
export const PHONE_PANE = 358;
const TAP_TARGET = 44;
/** A pixel has changed when its tone has, by more than this of 255: less is a wash the eye passes over. */
const CHANGED = 24;
/**
 * The fewest changed pixels a difference may show on the phone pane, from the opening view and in the view that gives it
 * its tap, in either theme: what the faintest thing in Room 12, its candle, shows from the opening view.
 */
export const LEAST_SEEN = 15;

/** The view that gives a region its tap: the opening one if it is a tap wide there, or the close one that shows it largest. */
export function tapView(scene: Scene, region: Box): Viewpoint {
  const [opening, ...close] = scene.viewpoints;
  if (tapSize(scene, opening, region) >= TAP_TARGET || !close.length) return opening;
  return close.reduce((best, view) => (tapSize(scene, view, region) > tapSize(scene, best, region) ? view : best));
}

/** How many pixels change inside a region's projection, between two renders of one view shrunk to the phone pane. */
export function pixelsSeen(scene: Scene, view: Pick<Viewpoint, "position" | "target">, region: Box, original: Luminance, altered: Luminance) {
  const rect = projectBox(scene, poseOfView(view), region);
  if (!rect) return 0;
  const { width, height } = original;
  let seen = 0;
  for (let y = Math.max(0, Math.floor(rect.y * height)); y < Math.min(height, (rect.y + rect.height) * height); y++) {
    for (let x = Math.max(0, Math.floor(rect.x * width)); x < Math.min(width, (rect.x + rect.width) * width); x++) {
      if (Math.abs(original.data[y * width + x] - altered.data[y * width + x]) > CHANGED) seen += 1;
    }
  }
  return seen;
}

/** The rays sent through a view to see what fills it: this many across and down. */
const [ACROSS, DOWN] = [32, 24];
/** How much of a close view a thing in the foreground may fill and still be cut by its edge. */
const FILLED = 0.1;
/** Nothing a view can be blocked by: what lies flat or is part of the shell, and the hearth, whose foot runs under every view of the mantel. */
const SHELL: ReadonlySet<string> = new Set(["rug", "window", "door", "hearth"]);

/**
 * How much of a close view each thing in its foreground fills, 0 to 1, for the things the frame's edge cuts: those nearer
 * the camera than every region the view gives a tap to, and neither one of those differences nor what they stand on.
 */
export function cutThings({ sets }: Layout, scene: Scene, view: Viewpoint, differences: readonly Candidate[]) {
  const framed = differences.filter(({ region }) => tapView(scene, region).key === view.key);
  const own = new Set(framed.flatMap(({ target }) => [target, sets[target].on]));
  const things = sets.flatMap(({ placement }, i) => {
    if (own.has(i) || SHELL.has(placement.piece)) return [];
    const change = differences.find(({ target }) => target === i)?.change;
    return (change ? [change.before, change.after] : [placement]).flatMap((one) => (one ? [{ i, box: boxOf(one) }] : []));
  });
  const pose = poseOfView(view);
  const { position: from, forward } = pose;
  const nearest = Math.min(...framed.map(({ region: { min, max } }) => ((min.x + max.x) / 2 - from.x) * forward.x + ((min.y + max.y) / 2 - from.y) * forward.y + (max.z - from.z) * forward.z));
  const fills = new Map<number, { rays: number; cut: boolean }>();
  for (let row = 0; row < DOWN; row++) {
    for (let column = 0; column < ACROSS; column++) {
      // The direction's part along the view is 1, so a ray enters a box at its depth.
      const ray = rayThrough(scene, pose, { x: (column + 0.5) / ACROSS, y: (row + 0.5) / DOWN });
      let first: { i: number; depth: number } | null = null;
      for (const { i, box } of things) {
        const depth = entry(ray, box);
        if (depth !== null && depth < (first?.depth ?? nearest)) first = { i, depth };
      }
      if (!first) continue;
      const fill = fills.get(first.i) ?? { rays: 0, cut: false };
      fill.rays += 1;
      fill.cut ||= row === 0 || column === 0 || row === DOWN - 1 || column === ACROSS - 1;
      fills.set(first.i, fill);
    }
  }
  return [...fills].flatMap(([i, { rays, cut }]) => (cut ? [{ piece: sets[i].placement.piece, share: rays / (ACROSS * DOWN) }] : []));
}

/** Whether a close view is filled by the back of something: a thing in its foreground, cut by its edge, over a tenth of it. */
export const blocked = (layout: Layout, scene: Scene, differences: readonly Candidate[]) =>
  scene.viewpoints.slice(1).some((view) => cutThings(layout, scene, view, differences).some(({ share }) => share > FILLED));

/** How much of a stool's width may stand before the desk's chair, from the opening view, before the two are drawn as one squat chair. */
const MERGED = 0.7;

/** Whether the footstool stands where the seat of the desk's chair would be, so that the two read as one thing from the opening view. */
export function readsAsOne({ sets }: Layout, scene: Scene) {
  const pose = poseOfView(scene.viewpoints[0]);
  const [stool, chair] = ["footstool", "slat-chair"].map((piece) => {
    const placed = sets.find(({ placement }) => placement.piece === piece);
    return placed && projectBox(scene, pose, boxOf(placed.placement));
  });
  if (!stool || !chair) return false;
  return Math.min(stool.x + stool.width, chair.x + chair.width) - Math.max(stool.x, chair.x) > MERGED * stool.width;
}
