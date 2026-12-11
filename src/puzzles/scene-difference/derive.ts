import { boxCentre } from "./regions";
import type { Box, Camera, Ray, Scene, View } from "./schema";

type Vector = Ray["origin"];

const UP: Vector = { x: 0, y: 1, z: 0 };
const add = (a: Vector, b: Vector): Vector => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a: Vector, b: Vector): Vector => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const scale = (a: Vector, k: number): Vector => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const dot = (a: Vector, b: Vector) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vector, b: Vector): Vector => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const normalise = (a: Vector) => scale(a, 1 / Math.hypot(a.x, a.y, a.z));
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const clampTo = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Nearer than this, a point is behind the lens for projection's purposes (millimetres). */
const NEAR = 1;

/** The camera at rest, relative to the opening view: no orbit, no pan, no dolly. */
export const OPENING: Camera = { panX: 0, panY: 0, dolly: 0, yaw: 0, pitch: 0 };

/** A camera's position and its right, up and forward axes. Upright: right is level. */
export function poseOfView({ position, target }: View) {
  const forward = normalise(sub(target, position));
  const right = normalise(cross(forward, UP));
  const up = cross(right, forward);
  return { position: { ...position }, forward, right, up };
}

export type Pose = ReturnType<typeof poseOfView>;

/** Where the live camera stands and looks: the opening view orbited about its target, then panned and dollied. */
export function poseOf(scene: Scene, camera: Camera): Pose {
  const { position, target } = scene.viewpoints[0];
  const offset = sub(position, target);
  const radius = Math.hypot(offset.x, offset.y, offset.z);
  const azimuth = Math.atan2(offset.x, offset.z) + radians(camera.yaw);
  const elevation = Math.asin(offset.y / radius) + radians(camera.pitch);
  const orbited = add(target, {
    x: radius * Math.sin(azimuth) * Math.cos(elevation),
    y: radius * Math.sin(elevation),
    z: radius * Math.cos(azimuth) * Math.cos(elevation),
  });
  const pose = poseOfView({ position: orbited, target });
  return {
    ...pose,
    position: add(
      orbited,
      add(add(scale(pose.right, camera.panX), scale(pose.up, camera.panY)), scale(pose.forward, camera.dolly)),
    ),
  };
}

const lensOf = (scene: Scene) => Math.tan(radians(scene.fov) / 2);

/**
 * Projects a point into the pane: `x` from 0 at the left edge to 1 at the right, `y` from 0 at the top to 1 at the
 * foot, and its depth along the view in millimetres. The same perspective three.js's camera draws.
 */
export function project(scene: Scene, pose: Pose, point: Vector) {
  const lens = lensOf(scene);
  const relative = sub(point, pose.position);
  const depth = dot(relative, pose.forward);
  return {
    x: (dot(relative, pose.right) / (depth * lens * scene.aspect) + 1) / 2,
    y: (1 - dot(relative, pose.up) / (depth * lens)) / 2,
    depth,
  };
}

const corners = ({ min, max }: Box) =>
  [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
    x: i & 1 ? max.x : min.x,
    y: i & 2 ? max.y : min.y,
    z: i & 4 ? max.z : min.z,
  }));

/** The pane rectangle a box covers, in the units of `project`, or null when part of it is behind the camera. */
export function projectBox(scene: Scene, pose: Pose, box: Box) {
  const points = corners(box).map((corner) => project(scene, pose, corner));
  if (points.some(({ depth }) => depth < NEAR)) return null;
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** The ray from the camera through a point of the pane, given as `project` gives it. */
export function rayThrough(scene: Scene, pose: Pose, point: { x: number; y: number }): Ray {
  const lens = lensOf(scene);
  const across = (2 * point.x - 1) * lens * scene.aspect;
  const upward = (1 - 2 * point.y) * lens;
  return {
    origin: pose.position,
    direction: add(pose.forward, add(scale(pose.right, across), scale(pose.up, upward))),
  };
}

/** The final answer's ray to a region: from the opening camera to the region's centre. */
export function rayToCentre(scene: Scene, region: Box): Ray {
  const { position } = scene.viewpoints[0];
  return { origin: position, direction: sub(boxCentre(region), position) };
}

export const insideBox = ({ min, max }: Box, point: Vector) =>
  point.x >= min.x && point.x <= max.x && point.y >= min.y && point.y <= max.y && point.z >= min.z && point.z <= max.z;

const KEYS = ["panX", "panY", "dolly", "yaw", "pitch"] as const;
const mix = (a: Camera, b: Camera, t: number) =>
  Object.fromEntries(KEYS.map((key) => [key, a[key] + (b[key] - a[key]) * t])) as Camera;

/** The camera held to the scene's limits on pan, dolly and orbit. */
export function withinLimits({ limits }: Scene, camera: Camera): Camera {
  return {
    panX: clampTo(camera.panX, -limits.panX, limits.panX),
    panY: clampTo(camera.panY, -limits.panY, limits.panY),
    dolly: clampTo(camera.dolly, limits.dollyMin, limits.dollyMax),
    yaw: clampTo(camera.yaw, -limits.yaw, limits.yaw),
    pitch: clampTo(camera.pitch, -limits.pitch, limits.pitch),
  };
}

/**
 * Moves the camera from `from` towards `to` as far as the scene allows: `to` is held to the limits, then, if its
 * position would leave the free-air volume, the move stops at the last point on the way that stays inside. `from`
 * must already be a camera this returned (or the opening), so the result is always in free air.
 */
export function clampCamera(scene: Scene, from: Camera, to: Camera): Camera {
  const limited = withinLimits(scene, to);
  const inside = (camera: Camera) => insideBox(scene.freeAir, poseOf(scene, camera).position);
  if (inside(limited)) return limited;
  let low = 0;
  let high = 1;
  for (let step = 0; step < 24; step++) {
    const middle = (low + high) / 2;
    if (inside(mix(from, limited, middle))) low = middle;
    else high = middle;
  }
  return mix(from, limited, low);
}

/** Part of the pane's half-height a framed region fills: seen from the opening direction, and square on to its wall. */
const FRAME_MARGIN = 0.55;
const WALL_MARGIN = 0.85;
/** A region under this share of its width and its height thick, across x or z, lies flat on a wall. */
const FLAT = 0.2;
const degrees = (angle: number) => (angle * 180) / Math.PI;

/**
 * The orbit that looks level and square on at a region lying flat on a wall (a window, a print), into the room along
 * the wall's normal; null for any other region, or where the scene's limits do not allow that orbit.
 */
function wallOrbit(scene: Scene, region: Box) {
  const { min, max } = region;
  const size = { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z };
  const axis = (["x", "z"] as const).find((a) => size[a] < FLAT * size.y && size[a] < FLAT * size[a === "x" ? "z" : "x"]);
  if (!axis) return null;
  const centre = boxCentre(region);
  const side = centre[axis] > (scene.bounds.min[axis] + scene.bounds.max[axis]) / 2 ? 1 : -1;
  const forward = { x: axis === "x" ? side : 0, y: 0, z: axis === "z" ? side : 0 };
  const { position, target } = scene.viewpoints[0];
  const offset = sub(position, target);
  const turn = degrees(Math.atan2(-forward.x, -forward.z) - Math.atan2(offset.x, offset.z));
  const yaw = ((((turn + 180) % 360) + 360) % 360) - 180;
  const pitch = -degrees(Math.asin(offset.y / Math.hypot(offset.x, offset.y, offset.z)));
  if (Math.abs(yaw) > scene.limits.yaw || Math.abs(pitch) > scene.limits.pitch) return null;
  return { orbit: { yaw, pitch }, axis, side };
}

/**
 * The camera that frames a found region, `fit`-style: on the line through the region's centre, as near as its corners
 * allow at the margin's share of the pane. A region flat on a wall is framed square on to the wall (`wallOrbit`), and
 * no nearer than the free-air face, so the move is not cut short off its centre; any other from the opening direction.
 * The caller sends it through `clampCamera`.
 */
export function frameRegion(scene: Scene, region: Box): Camera {
  const wall = wallOrbit(scene, region);
  const orbit = wall?.orbit ?? { yaw: 0, pitch: 0 };
  const margin = wall ? WALL_MARGIN : FRAME_MARGIN;
  const pose = poseOf(scene, { ...OPENING, ...orbit });
  const centre = boxCentre(region);
  const lens = lensOf(scene);
  let distance = 0;
  for (const corner of corners(region)) {
    const offset = sub(corner, centre);
    const along = dot(offset, pose.forward);
    const sideways = Math.abs(dot(offset, pose.right)) / (margin * lens * scene.aspect);
    const upwards = Math.abs(dot(offset, pose.up)) / (margin * lens);
    distance = Math.max(distance, sideways - along, upwards - along);
  }
  if (wall) {
    const { axis, side } = wall;
    const face = (side > 0 ? scene.freeAir.max : scene.freeAir.min)[axis];
    distance = Math.max(distance, side * (centre[axis] - face) + 1);
  }
  const shift = sub(sub(centre, scale(pose.forward, distance)), pose.position);
  return {
    panX: dot(shift, pose.right),
    panY: dot(shift, pose.up),
    dolly: dot(shift, pose.forward),
    ...orbit,
  };
}

/** How far the live camera is from the opening target along its view, the depth pans and dollies are scaled to. */
export function focusDepth(scene: Scene, camera: Camera) {
  const pose = poseOf(scene, camera);
  return Math.max(200, dot(sub(scene.viewpoints[0].target, pose.position), pose.forward));
}

/** The camera panned so the room follows a drag of `dx`, `dy` (fractions of the pane's height) at the focus depth. */
export function panBy(scene: Scene, camera: Camera, dx: number, dy: number): Camera {
  const mm = 2 * focusDepth(scene, camera) * lensOf(scene);
  return { ...camera, panX: camera.panX - dx * mm, panY: camera.panY + dy * mm };
}

/**
 * The camera moved along the ray through a point of the pane so that what lies at the focus depth there grows by
 * `factor` (below 1 backs away). The point under the pointer stays under it.
 */
export function dollyToward(scene: Scene, camera: Camera, point: { x: number; y: number }, factor: number): Camera {
  const lens = lensOf(scene);
  const distance = focusDepth(scene, camera) * (1 - 1 / factor);
  const across = (2 * point.x - 1) * lens * scene.aspect;
  const upward = (1 - 2 * point.y) * lens;
  const step = distance / Math.hypot(1, across, upward);
  return {
    ...camera,
    dolly: camera.dolly + step,
    panX: camera.panX + step * across,
    panY: camera.panY + step * upward,
  };
}

/** The camera orbited about the opening target by a drag of `dx`, `dy` (fractions of the pane's height). */
export function orbitBy(camera: Camera, dx: number, dy: number): Camera {
  return { ...camera, yaw: camera.yaw - dx * 60, pitch: camera.pitch + dy * 40 };
}

/** Two fingers that have slid or spread by less than this many pixels have not yet shown what they are doing. */
const TWO_FINGER_SLOP = 12;
type Point = { x: number; y: number };
type Fingers = readonly [Point, Point];

/** Two fingers' middle and the distance between them. */
export function grip([a, b]: Fingers) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
}

/**
 * What two fingers are doing, from where they went down to where they are: a pinch (the distance between them has
 * changed by more than their middle has moved) zooms, a swipe of both together orbits; null until it shows.
 */
export function classifyTwoFingers(start: Fingers, now: Fingers): "zoom" | "orbit" | null {
  const from = grip(start);
  const to = grip(now);
  const spread = Math.abs(to.spread - from.spread);
  const slide = Math.hypot(to.x - from.x, to.y - from.y);
  if (Math.max(spread, slide) < TWO_FINGER_SLOP) return null;
  return spread > slide ? "zoom" : "orbit";
}

/** The camera eased between two others (cubic in and out), for a fly that each frame sends through `clampCamera`. */
export function easeCamera(from: Camera, to: Camera, u: number) {
  const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
  return mix(from, to, e);
}

/** One press of a camera button or key: a pan of a tenth of the pane, a 15-degree turn (5 up or down), a 1.25x zoom. */
const STEP_PAN = 0.1;
const STEP_YAW = 0.25;
const STEP_PITCH = 0.125;
export const ZOOM_STEP = 1.25;
const CENTRE = { x: 0.5, y: 0.5 };

/**
 * The camera moves the on-screen buttons and their keys make, each the gesture it stands for at a fixed step: a move
 * goes the way it names (the view slides), a turn looks the way it names (the camera orbits the opening target the
 * other way), a zoom goes towards or away from the middle of the pane. The caller sends the result through `clampCamera`.
 */
export const cameraSteps = {
  "move-left": (scene: Scene, camera: Camera) => panBy(scene, camera, STEP_PAN, 0),
  "move-right": (scene: Scene, camera: Camera) => panBy(scene, camera, -STEP_PAN, 0),
  "move-up": (scene: Scene, camera: Camera) => panBy(scene, camera, 0, STEP_PAN),
  "move-down": (scene: Scene, camera: Camera) => panBy(scene, camera, 0, -STEP_PAN),
  "turn-left": (_: Scene, camera: Camera) => orbitBy(camera, -STEP_YAW, 0),
  "turn-right": (_: Scene, camera: Camera) => orbitBy(camera, STEP_YAW, 0),
  "turn-up": (_: Scene, camera: Camera) => orbitBy(camera, 0, -STEP_PITCH),
  "turn-down": (_: Scene, camera: Camera) => orbitBy(camera, 0, STEP_PITCH),
  "zoom-in": (scene: Scene, camera: Camera) => dollyToward(scene, camera, CENTRE, ZOOM_STEP),
  "zoom-out": (scene: Scene, camera: Camera) => dollyToward(scene, camera, CENTRE, 1 / ZOOM_STEP),
};

export type CameraStep = keyof typeof cameraSteps;
