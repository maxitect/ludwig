import { clampCamera, frameRegion, OPENING, poseOf, poseOfView, projectBox } from "./derive";
import { type Extent, SIZES } from "./kit/sizes";
import { boxCentre, boxUnion } from "./regions";
import type { Box, Placement, Plan, PlanChange, Scene, Viewpoint } from "./schema";

/** Room height, and where the back wall's face stands: every plan shares them with Room 12. */
const CEILING = 2700;
const BACK = -2400;
/** Pieces that hang on a wall: their shadow falls down it, not back along a surface. */
const HUNG: ReadonlySet<string> = new Set(["picture", "mirror", "wreath"]);
/** What a region keeps clear round the change it holds: the ink silhouette is 8 mm, and a block of a render about 6. */
const PAD = 26;
/** A region is at least this wide and tall, so that a cup or a candle is still a thumb wide in a close view. */
const LEAST = 340;

export const sizeOf = ({ piece, variant }: Placement) => SIZES[piece][variant];

/** An extent about a piece's own origin, turned and moved to where the piece stands, rounded out to whole millimetres. */
export function standBox([x1, y1, z1, x2, y2, z2]: Extent, { x, y, z, yaw }: Pick<Placement, "x" | "y" | "z" | "yaw">): Box {
  const turn = (yaw * Math.PI) / 180;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const xs = [x1, x2].flatMap((a) => [z1, z2].map((b) => a * c + b * s));
  const zs = [x1, x2].flatMap((a) => [z1, z2].map((b) => b * c - a * s));
  const low = (values: number[]) => Math.floor(Math.min(...values) + 1e-6);
  const high = (values: number[]) => Math.ceil(Math.max(...values) - 1e-6);
  return {
    min: { x: x + low(xs) + 0, y: y + y1, z: z + low(zs) + 0 },
    max: { x: x + high(xs) + 0, y: y + y2, z: z + high(zs) + 0 },
  };
}

/** The box a placement fills as it stands: at rest, or grown by what its state puts outside that (an open drawer). */
export function boxOf(placement: Placement): Box {
  const { box, states } = sizeOf(placement);
  const rest = standBox(box, placement);
  const part = states?.[placement.state];
  return part ? boxUnion(rest, standBox(part, placement)) : rest;
}

const samePlace = (a: Placement, b: Placement) =>
  a.piece === b.piece && a.variant === b.variant && a.x === b.x && a.y === b.y && a.z === b.z && a.yaw === b.yaw;

/** What a change occupies before and after: only the part a new state alters, when the piece itself stays where it is. */
export function changeBoxes({ before, after }: PlanChange) {
  if (before && after && samePlace(before, after)) {
    const parts = [before, after].flatMap((placement) => {
      const part = sizeOf(placement).states?.[placement.state];
      return part ? [standBox(part, placement)] : [];
    });
    const part = parts.reduce(boxUnion);
    return { before: part, after: part };
  }
  return { before: before && boxOf(before), after: after && boxOf(after) };
}

/**
 * A difference's region: the change's boxes before and after, padded, and grown to hold its shadow. The key light comes
 * down from straight in front, two down for every one back, so a thing on a surface throws its shadow back by half its
 * height, and a thing hung on a wall throws it down by twice what it stands off.
 */
export function regionOf(plan: Pick<Plan, "width" | "depth">, change: PlanChange): Box {
  const { before, after } = changeBoxes(change);
  const { min, max } = before && after ? boxUnion(before, after) : (before ?? after)!;
  const hung = HUNG.has((change.before ?? change.after)!.piece);
  const back = hung ? 0 : Math.ceil((max.y - min.y) / 2);
  const down = hung ? 2 * (max.z - min.z) : 0;
  const wide = Math.max(PAD, Math.ceil((LEAST - (max.x - min.x)) / 2));
  const x = plan.width / 2;
  const foot = Math.max(0, min.y - PAD - down);
  return {
    min: { x: Math.max(-x, min.x - wide), y: foot, z: Math.max(BACK, min.z - PAD - back) },
    max: { x: Math.min(x, max.x + wide), y: Math.min(CEILING, Math.max(max.y + PAD, foot + LEAST)), z: Math.min(BACK + plan.depth, max.z + PAD) },
  };
}

/**
 * The opening camera: at the front, eye height, a little off the room's centre line, away from the side wall that has the
 * hearth (or, with the hearth on the back wall, the window), so that wall is seen less edge-on.
 */
function openingView({ depth, pieces }: Plan): Viewpoint {
  const aside = -Math.sign((["hearth", "window"] as const).map((key) => pieces.find(({ piece, yaw }) => piece === key && yaw !== 0)?.x ?? 0).find(Boolean) ?? 0) * 350;
  return {
    key: "opening",
    label: "The whole room",
    position: { x: aside, y: 1600, z: BACK + depth - 300 },
    target: { x: Math.round(aside * 0.3), y: 1000, z: BACK + 1200 },
  };
}

/** Clearance between the camera and anything drawn. */
const CLEAR = 130;

/** The largest box with nothing in it that holds the opening camera and lies inside the walls: where the camera may go. */
function freeAirOf(plan: Plan, solids: readonly Box[], camera: Viewpoint["position"]): Box {
  const [x, front] = [plan.width / 2 - CLEAR, BACK + plan.depth - CLEAR];
  const tops = [820, ...solids.map(({ max }) => max.y + CLEAR)].filter((y) => y >= 820 && y <= camera.y - 100);
  let best: Box | null = null;
  let bestVolume = 0;
  for (const low of new Set(tops)) {
    const tall = solids.filter(({ min, max }) => max.y + CLEAR > low && min.y - CLEAR < 2550);
    const side = (sign: 1 | -1, back: number) =>
      tall.reduce((reach, { min, max }) => {
        const near = sign > 0 ? min.x - CLEAR : -max.x - CLEAR;
        return max.z + CLEAR > back && near >= sign * camera.x ? Math.min(reach, near) : reach;
      }, x);
    for (const back of new Set([BACK + CLEAR, ...tall.map(({ max }) => max.z + CLEAR)])) {
      if (back >= camera.z) continue;
      const [right, left] = [side(1, back), side(-1, back)];
      const blocked = tall.some(({ min, max }) => max.z + CLEAR > back && min.x - CLEAR < right && max.x + CLEAR > -left);
      if (blocked) continue;
      const volume = (right + left) * (front - back) * (2550 - low);
      if (volume > bestVolume) {
        bestVolume = volume;
        best = { min: { x: -left, y: low, z: back }, max: { x: right, y: 2550, z: front } };
      }
    }
  }
  if (!best) throw new Error("the opening camera is not in free air");
  return best;
}

const PHONE_PANE = 358;
const TAP_TARGET = 44;
/** A region's shorter side on the narrowest phone pane from a view, or 0 when it is not wholly in frame. */
export function tapSize(scene: Scene, view: Pick<Viewpoint, "position" | "target">, region: Box) {
  const rect = projectBox(scene, poseOfView(view), region);
  if (!rect || rect.x < 0 || rect.y < 0 || rect.x + rect.width > 1 || rect.y + rect.height > 1) return 0;
  return Math.min(rect.width * PHONE_PANE, (rect.height * PHONE_PANE) / scene.aspect);
}

/** A close view stands off far enough to show what is round a change, not the change alone: this much of the room across. */
const SURROUND = 520;
const atLeast = (region: Box): Box => {
  const centre = boxCentre(region);
  return boxUnion(region, {
    min: { x: centre.x - SURROUND, y: Math.max(0, centre.y - SURROUND * 0.75), z: region.min.z },
    max: { x: centre.x + SURROUND, y: centre.y + SURROUND * 0.75, z: region.max.z },
  });
};

/** The view that frames some regions together, along the opening view's own line of sight, `nearer` than `frameRegion` stands, in whole millimetres. */
function closeView(scene: Scene, regions: readonly Box[], nearer: number): Pick<Viewpoint, "position" | "target"> {
  const whole = regions.map(atLeast).reduce(boxUnion);
  const framed = frameRegion(scene, whole);
  const centre = boxCentre(whole);
  const from = poseOf(scene, framed).position;
  const distance = Math.hypot(centre.x - from.x, centre.y - from.y, centre.z - from.z);
  const { position, forward } = poseOf(scene, clampCamera(scene, OPENING, { ...framed, dolly: framed.dolly + distance * (1 - nearer) }));
  const reach = Math.max(600, distance * nearer);
  const round = (at: typeof position) => ({ x: Math.round(at.x) + 0, y: Math.round(at.y) + 0, z: Math.round(at.z) + 0 });
  return {
    position: round(position),
    target: round({ x: position.x + forward.x * reach, y: position.y + forward.y * reach, z: position.z + forward.z * reach }),
  };
}

/** How much nearer than the solver's own framing a close view may stand, to give a small region its tap. */
const NEARER = [1, 0.85, 0.72, 0.62];

const PARTS = {
  2: [["left", "The left of the room"], ["right", "The right of the room"]],
  3: [["left", "The left of the room"], ["middle", "The middle of the room"], ["right", "The right of the room"]],
} as const;

/** Every way to cut a list, in its order, into `parts` runs that are not empty. */
function runs<T>(list: readonly T[], parts: number): (readonly T[])[][] {
  if (parts === 1) return [[list]];
  return Array.from({ length: Math.max(0, list.length - parts + 1) }, (_, i) => i + 1).flatMap((cut) => runs(list.slice(cut), parts - 1).map((rest) => [list.slice(0, cut), ...rest]));
}

/**
 * The close views, across the room from left to right, split and drawn up where they make the smallest region of all
 * largest: every region under a tap wide from the opening view has to be a tap wide in one of them. Two, or three where
 * no two do it.
 */
function closeViews(scene: Scene, regions: readonly Box[]): Viewpoint[] {
  const small = regions.filter((region) => tapSize(scene, scene.viewpoints[0], region) < TAP_TARGET);
  const framed = (small.length > 1 ? small : [...regions]).toSorted((a, b) => boxCentre(a).x - boxCentre(b).x);
  if (framed.length < 2) return [];
  /** The farthest view of a group that gives every region in it a tap and a little over, or the one that comes nearest to it. */
  const best = (group: readonly Box[]) => {
    const tries = NEARER.map((nearer) => {
      const view = closeView(scene, group, nearer);
      return { view, size: Math.min(...group.map((region) => tapSize(scene, view, region))) };
    });
    return tries.find(({ size }) => size >= TAP_TARGET * 1.15) ?? tries.reduce((a, b) => (b.size > a.size ? b : a));
  };
  const least = (views: readonly { size: number }[]) => Math.min(...views.map(({ size }) => size));
  const split = (parts: 2 | 3) =>
    runs(framed, parts)
      .map((groups) => groups.map(best))
      .reduce((a, b) => (least(b) > least(a) ? b : a))
      .map(({ view, size }, i) => ({ size, view: { key: PARTS[parts][i][0], label: PARTS[parts][i][1], ...view } }));
  const pair = split(2);
  const chosen = framed.length > 2 && least(pair) < TAP_TARGET ? split(3) : pair;
  return chosen.map(({ view }) => view);
}

/** Pieces that lie flat on the floor or are part of a wall: nothing the camera has to keep out of. */
const FLUSH: ReadonlySet<string> = new Set(["rug", "window", "door"]);

/**
 * A plan's scene: the boxes of what stands in the room, the camera's free air, limits and viewpoints. All of it follows
 * from the plan, so none of it is written by hand or kept beside it.
 */
export function sceneOf(plan: Plan): Scene {
  const changes = plan.changes.map((change, i) => ({ key: `${(change.before ?? change.after)!.piece}-${i + 1}`, ...changeBoxes(change) }));
  const still = plan.changes.flatMap(({ before, after }) => (before && after && samePlace(before, after) ? [before] : []));
  const fixtures = [...plan.pieces, ...still].map((placement, i) => ({ key: `${placement.piece}-${i + 1}`, box: boxOf(placement) }));
  const solids = [
    ...[...plan.pieces, ...still].filter(({ piece }) => !FLUSH.has(piece)).map(boxOf),
    ...changes.flatMap(({ before, after }) => [before, after].flatMap((box) => (box ? [box] : []))),
  ];
  const opening = openingView(plan);
  const scene: Scene = {
    bounds: { min: { x: -plan.width / 2, y: 0, z: BACK }, max: { x: plan.width / 2, y: CEILING, z: BACK + plan.depth } },
    aspect: 4 / 3,
    fov: 58,
    viewpoints: [opening],
    limits: { panX: 1800, panY: 800, dollyMin: -400, dollyMax: 6400, yaw: 95, pitch: 10 },
    fixtures,
    freeAir: freeAirOf(plan, solids, opening.position),
    changes,
  };
  const regions = plan.changes.map((change) => regionOf(plan, change));
  return { ...scene, viewpoints: [opening, ...closeViews(scene, regions)] };
}
