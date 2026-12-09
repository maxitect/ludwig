import { describe, expect, it } from "vitest";
import { entry, findDifferenceAlong } from "./regions";
import type { Box, Ray } from "./schema";

type Triple = readonly [number, number, number];

const box = (min: Triple, max: Triple): Box => ({
  min: { x: min[0], y: min[1], z: min[2] },
  max: { x: max[0], y: max[1], z: max[2] },
});
const ray = (origin: Triple, direction: Triple): Ray => ({
  origin: { x: origin[0], y: origin[1], z: origin[2] },
  direction: { x: direction[0], y: direction[1], z: direction[2] },
});

/** A chair-sized region in front of the wall at z = -2000, a smaller one nearer the camera on the same line, and one aside. */
const far = { index: 0, region: box([-200, 0, -1200], [200, 900, -800]) };
const near = { index: 1, region: box([-100, 300, 0], [100, 500, 200]) };
const aside = { index: 2, region: box([1000, 0, -1000], [1400, 400, -600]) };

describe("entry", () => {
  it("enters a box straight ahead at its near face", () => {
    expect(entry(ray([0, 450, 1000], [0, 0, -1]), far.region)).toBe(1800);
  });

  it("counts in multiples of the direction", () => {
    expect(entry(ray([0, 450, 1000], [0, 0, -2]), far.region)).toBe(900);
  });

  it("is 0 for a ray that starts inside the box", () => {
    expect(entry(ray([0, 100, -1000], [1, 0, 0]), far.region)).toBe(0);
  });

  it("misses a box behind the ray's origin", () => {
    expect(entry(ray([0, 450, -3000], [0, 0, -1]), far.region)).toBeNull();
  });

  it("misses a box the ray passes beside, parallel to an axis", () => {
    expect(entry(ray([300, 450, 1000], [0, 0, -1]), far.region)).toBeNull();
  });

  it("enters a box on a diagonal at the last of its slab entries", () => {
    // From (0, 450, 1000) along (1200, -250, -1800): x reaches 1000 at t = 1000/1200, z reaches -600 at t = 1600/1800,
    // and y stays inside 0..400 from t = 50/250 to t = 450/250. Entry is the latest, 1600/1800.
    const t = entry(ray([0, 450, 1000], [1200, -250, -1800]), aside.region);
    expect(t).toBeCloseTo(1600 / 1800, 10);
  });
});

describe("findDifferenceAlong", () => {
  const all = [far, near, aside];

  it("finds the region a ray goes through", () => {
    expect(findDifferenceAlong(all, ray([1200, 200, 1000], [0, 0, -1]))).toBe(aside);
  });

  it("takes the nearer of two regions on one ray, whatever their order", () => {
    const through = ray([0, 400, 1000], [0, 0, -1]);
    expect(findDifferenceAlong(all, through)).toBe(near);
    expect(findDifferenceAlong([...all].reverse(), through)).toBe(near);
  });

  it("finds nothing for a ray that misses every region", () => {
    expect(findDifferenceAlong(all, ray([0, 2000, 1000], [0, 0, -1]))).toBeNull();
    expect(findDifferenceAlong(all, ray([0, 450, 1000], [0, 0, 1]))).toBeNull();
  });

  it("finds a removed thing's region from a ray aimed at the wall behind it", () => {
    // The chair in `far` is gone, so the ray lands on the wall at (0, 700, -2000); it still passes through the region.
    const camera = [0, 1500, 2000] as const;
    const wall = [0, 700, -2000] as const;
    const found = findDifferenceAlong(
      [far, aside],
      ray(camera, [wall[0] - camera[0], wall[1] - camera[1], wall[2] - camera[2]]),
    );
    expect(found).toBe(far);
  });
});
