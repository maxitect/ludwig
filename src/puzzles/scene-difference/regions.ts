import type { Box, Ray } from "./schema";

const AXES = ["x", "y", "z"] as const;

/**
 * Where a ray enters a box, as a multiple of its direction (the slab test), or null when it never does. A ray that
 * starts inside the box enters it at 0.
 */
export function entry({ origin, direction }: Ray, { min, max }: Box) {
  let near = 0;
  let far = Infinity;
  for (const axis of AXES) {
    const o = origin[axis];
    const d = direction[axis];
    if (d === 0) {
      if (o < min[axis] || o > max[axis]) return null;
      continue;
    }
    const a = (min[axis] - o) / d;
    const b = (max[axis] - o) / d;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return null;
  }
  return near;
}

/** The difference whose region a ray enters first, or null. Nothing else in the room is tested. */
export function findDifferenceAlong<T extends { region: Box }>(
  differences: readonly T[],
  ray: Ray,
) {
  let best: T | null = null;
  let nearest = Infinity;
  for (const difference of differences) {
    const t = entry(ray, difference.region);
    if (t !== null && t < nearest) {
      nearest = t;
      best = difference;
    }
  }
  return best;
}

export const boxCentre = ({ min, max }: Box) => ({
  x: (min.x + max.x) / 2,
  y: (min.y + max.y) / 2,
  z: (min.z + max.z) / 2,
});

export const boxContains = (outer: Box, inner: Box) =>
  AXES.every(
    (axis) =>
      inner.min[axis] >= outer.min[axis] && inner.max[axis] <= outer.max[axis],
  );

export const boxesOverlap = (a: Box, b: Box) =>
  AXES.every((axis) => a.min[axis] < b.max[axis] && b.min[axis] < a.max[axis]);

export const boxUnion = (a: Box, b: Box): Box => ({
  min: { x: Math.min(a.min.x, b.min.x), y: Math.min(a.min.y, b.min.y), z: Math.min(a.min.z, b.min.z) },
  max: { x: Math.max(a.max.x, b.max.x), y: Math.max(a.max.y, b.max.y), z: Math.max(a.max.z, b.max.z) },
});
