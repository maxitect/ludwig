import type { Box, Scene } from "../../schema";

const box = (min: [number, number, number], max: [number, number, number]): Box => ({
  min: { x: min[0], y: min[1], z: min[2] },
  max: { x: max[0], y: max[1], z: max[2] },
});

/**
 * A greybox test room for the scene-difference type: a back wall at z = -2000, side walls at x = ±2500, a cabinet, a
 * table and a shelf, and three changes. The crate moves, the post (clear of the wall) goes, the box on the table turns
 * from red to grey.
 */
export const scene = {
  bounds: box([-2500, 0, -2000], [2500, 2700, 3200]),
  aspect: 4 / 3,
  fov: 50,
  viewpoints: [
    { key: "opening", label: "The whole room", position: { x: 0, y: 1700, z: 2800 }, target: { x: 0, y: 600, z: -800 } },
    { key: "left", label: "The left side", position: { x: -1000, y: 1300, z: 700 }, target: { x: -1000, y: 450, z: -900 } },
    { key: "middle", label: "The table", position: { x: 0, y: 1500, z: 600 }, target: { x: 0, y: 800, z: -900 } },
    { key: "right", label: "The right side", position: { x: 1100, y: 1300, z: 700 }, target: { x: 1100, y: 450, z: -900 } },
  ],
  limits: { panX: 1600, panY: 900, dollyMin: -300, dollyMax: 2800, yaw: 18, pitch: 10 },
  fixtures: [
    { key: "cabinet", box: box([-2200, 0, -2000], [-1500, 1400, -1550]) },
    { key: "table", box: box([-600, 0, -1300], [600, 720, -500]) },
    { key: "shelf", box: box([1300, 900, -2000], [2200, 960, -1750]) },
  ],
  freeAir: box([-2300, 150, -250], [2300, 2550, 3100]),
  changes: [
    { key: "crate", before: box([800, 0, -950], [1100, 300, -650]), after: box([1150, 0, -950], [1450, 300, -650]) },
    { key: "post", before: box([-1150, 0, -850], [-950, 950, -650]), after: null },
    { key: "box", before: box([-150, 720, -1000], [150, 1000, -800]), after: box([-150, 720, -1000], [150, 1000, -800]) },
  ],
} satisfies Scene;
