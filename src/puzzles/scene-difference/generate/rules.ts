import { boxOf } from "../plan";
import { boxesOverlap } from "../regions";
import type { Box, Placement } from "../schema";
import type { Layout, Placed } from "./layout";
import { tucked } from "./pieces";

const BACK = -2400;
/** Pieces nothing stands in the way of: they lie flat, or hang, or are the wall itself. */
const FLAT: ReadonlySet<string> = new Set(["rug", "window", "door"]);
const HUNG: ReadonlySet<string> = new Set(["picture", "mirror", "wreath", "wall-shelf"]);
const SEATS: ReadonlySet<string> = new Set(["settee", "easy-chair", "barrel-chair"]);

export const RULES = ["collision", "outside", "window blocked", "fire blocked", "walkway", "seat turned away", "crowds the camera", "bare", "two seats read as one"] as const;
export type Rule = (typeof RULES)[number];

const shrink = ({ min, max }: Box, by: number): Box => ({ min: { x: min.x + by, y: min.y + by, z: min.z + by }, max: { x: max.x - by, y: max.y - by, z: max.z - by } });

/** Whether two placed things run into each other. What stands on a thing touches it, and a hung thing may touch its wall. */
function collide(sets: readonly Placed[], boxes: readonly Box[], i: number, j: number) {
  const [a, b] = [sets[i], sets[j]];
  // The desk's chair is drawn up into its kneehole.
  if ([a, b].every(({ placement: { piece } }) => piece === "desk" || piece === "slat-chair") || tucked(a.placement, b.placement)) return false;
  if (FLAT.has(a.placement.piece) || FLAT.has(b.placement.piece) || a.on === j || b.on === i) return false;
  return boxesOverlap(shrink(boxes[i], 4), shrink(boxes[j], 4));
}

const CELL = 100;
/** Half of the 700 mm a person needs to pass. */
const SHOULDER = 350;

/** Whether someone can walk, 700 mm wide, from the front of the room to the door and to the bed. */
function walkable(layout: Layout, boxes: readonly Box[]) {
  const [columns, rows] = [Math.ceil(layout.width / CELL), Math.ceil(layout.depth / CELL)];
  const floor = layout.sets.flatMap(({ placement }, i) => (FLAT.has(placement.piece) || boxes[i].min.y > 400 ? [] : [boxes[i]]));
  const centre = (column: number, row: number) => [-layout.width / 2 + (column + 0.5) * CELL, BACK + (row + 0.5) * CELL] as const;
  const free = (column: number, row: number) => {
    const [x, z] = centre(column, row);
    if (Math.abs(x) > layout.width / 2 - SHOULDER || z > BACK + layout.depth - SHOULDER) return false;
    return floor.every(({ min, max }) => Math.hypot(Math.max(min.x - x, 0, x - max.x), Math.max(min.z - z, 0, z - max.z)) >= SHOULDER);
  };
  const reached = new Uint8Array(columns * rows);
  const start = [Math.floor(columns / 2), rows - 5] as const;
  if (!free(...start)) return false;
  const queue: (readonly [number, number])[] = [start];
  reached[start[1] * columns + start[0]] = 1;
  while (queue.length) {
    const [column, row] = queue.pop()!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [c, r] = [column + dc, row + dr];
      if (c < 0 || r < 0 || c >= columns || r >= rows || reached[r * columns + c] || !free(c, r)) continue;
      reached[r * columns + c] = 1;
      queue.push([c, r]);
    }
  }
  /** Someone standing within arm's reach of the thing has got to it. */
  const near = (box: Box, within: number) => {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        if (!reached[row * columns + column]) continue;
        const [x, z] = centre(column, row);
        if (Math.hypot(Math.max(box.min.x - x, 0, x - box.max.x), Math.max(box.min.z - z, 0, z - box.max.z)) <= within) return true;
      }
    }
    return false;
  };
  return layout.sets.every(({ placement: { piece } }, i) => !["door", "bed"].includes(piece) || near(boxes[i], 500));
}

/** How far a placement is turned from a point, in degrees: 0 looks straight at it. */
function turnedFrom({ x, z, yaw }: Placement, tx: number, tz: number) {
  const turn = (yaw * Math.PI) / 180;
  const [dx, dz] = [tx - x, tz - z];
  return (Math.acos((dx * Math.sin(turn) + dz * Math.cos(turn)) / Math.max(1, Math.hypot(dx, dz))) * 180) / Math.PI;
}

/** The first rule a layout breaks, or null when it is a room someone could live in. */
export function ruleBroken(layout: Layout): Rule | null {
  const { sets } = layout;
  const boxes = sets.map(({ placement }) => boxOf(placement));
  const x = layout.width / 2;
  if (boxes.some(({ min, max }, i) => !FLAT.has(sets[i].placement.piece) && (min.x < -x || max.x > x || min.z < BACK || max.z > BACK + layout.depth))) return "outside";
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) if (collide(sets, boxes, i, j)) return "collision";
  const hearth = sets.find(({ placement }) => placement.piece === "hearth")!.placement;
  const reach = (from: number, to: number, half: number) => {
    const turn = (hearth.yaw * Math.PI) / 180;
    const corner = (px: number, pz: number) => [hearth.x + px * Math.cos(turn) + pz * Math.sin(turn), hearth.z + pz * Math.cos(turn) - px * Math.sin(turn)] as const;
    const [a, b] = [corner(-half, from), corner(half, to)];
    return { min: { x: Math.min(a[0], b[0]), y: 560, z: Math.min(a[1], b[1]) }, max: { x: Math.max(a[0], b[0]), y: 1200, z: Math.max(a[1], b[1]) } };
  };
  const others = boxes.filter((_, i) => !["hearth", "window", "door"].includes(sets[i].placement.piece));
  const beforeFire = reach(930, 1350, 550);
  if (others.some((box) => boxesOverlap(box, beforeFire))) return "fire blocked";
  for (const { placement } of sets.filter(({ placement }) => placement.piece === "window")) {
    const { min, max } = boxOf(placement);
    const before: Box = {
      min: { x: min.x - (placement.x > 100 ? 600 : 0), y: 960, z: min.z },
      max: { x: max.x + (placement.x < -100 ? 600 : 0), y: 1900, z: max.z + (placement.yaw === 0 ? 300 : 0) },
    };
    if (sets.some(({ placement: { piece } }, i) => !["window", "hearth", "small-lamp", "vase"].includes(piece) && boxesOverlap(boxes[i], before))) return "window blocked";
  }
  const targets = sets.flatMap(({ placement: { piece, x, z } }) => (piece === "low-table" || piece === "side-table" ? [[x, z] as const] : []));
  targets.push([hearth.x, hearth.z]);
  if (sets.some(({ placement }) => SEATS.has(placement.piece) && Math.min(...targets.map(([tx, tz]) => turnedFrom(placement, tx, tz))) > 45)) return "seat turned away";
  // Nothing tall stands so near the lens that it fills the frame or is cut by its foot.
  if (boxes.some(({ max }, i) => !FLAT.has(sets[i].placement.piece) && !HUNG.has(sets[i].placement.piece) && max.z > (max.y > 700 ? 1000 : 1150))) return "crowds the camera";
  if (sets.filter(({ on }) => on !== undefined).length < 9) return "bare";
  if (!walkable(layout, boxes)) return "walkway";
  return null;
}
