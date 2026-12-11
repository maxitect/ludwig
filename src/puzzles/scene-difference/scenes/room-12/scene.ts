import type { Box, Scene } from "../../schema";

const box = (min: [number, number, number], max: [number, number, number]): Box => ({
  min: { x: min[0], y: min[1], z: min[2] },
  max: { x: max[0], y: max[1], z: max[2] },
});

/**
 * Room 12 of the Hollin Moor, as if Frank Lloyd Wright had built it: 5,400 wide between its plaster faces (the bounds run 70 into the right wall, where the window glass and the snow against it lie), the back wall at z = -2400, the hearth
 * on its centre line, the bed's head on the left wall and the art-glass window on the right. The plan and elevations
 * are in `docs/research/room-12-3d/`. Seven changes, from the night porter's last look at ten to Christmas morning.
 */
export const scene = {
  bounds: box([-2700, 0, -2400], [2770, 2700, 3600]),
  aspect: 4 / 3,
  fov: 58,
  viewpoints: [
    { key: "opening", label: "The whole room", position: { x: 0, y: 1600, z: 3300 }, target: { x: 0, y: 1000, z: -1200 } },
    { key: "hearth", label: "The hearth", position: { x: 200, y: 1300, z: -300 }, target: { x: 250, y: 950, z: -2100 } },
    { key: "right", label: "The window and the chair", position: { x: 0, y: 1550, z: 900 }, target: { x: 1900, y: 800, z: -900 } },
    { key: "left", label: "The bed and the rug", position: { x: -300, y: 1500, z: 1500 }, target: { x: -1600, y: 300, z: -500 } },
    { key: "print", label: "The print", position: { x: -1300, y: 1600, z: 0 }, target: { x: -1950, y: 1550, z: -2400 } },
  ],
  limits: { panX: 1800, panY: 800, dollyMin: -400, dollyMax: 6400, yaw: 90, pitch: 10 },
  fixtures: [
    { key: "breast", box: box([-1200, 0, -2400], [1200, 2700, -2000]) },
    { key: "hearth", box: box([-1500, 0, -2000], [1500, 240, -1500]) },
    { key: "cabinet-left", box: box([-2700, 0, -2400], [-1200, 750, -1980]) },
    { key: "cabinet-right", box: box([1200, 0, -2400], [2700, 750, -1980]) },
    { key: "shelf", box: box([-2700, 1260, -2400], [2700, 1310, -1820]) },
    { key: "band", box: box([-2700, 1980, -2400], [2700, 2060, -2375]) },
    { key: "lamp", box: box([1860, 750, -2340], [2140, 1180, -2060]) },
    { key: "headboard", box: box([-2700, 0, -1700], [-2550, 1130, 100]) },
    { key: "bed", box: box([-2680, 0, -1460], [-680, 590, -40]) },
    { key: "night-table", box: box([-2680, 0, 100], [-2250, 500, 500]) },
    { key: "table", box: box([-700, 0, -1080], [500, 375, -620]) },
    { key: "suitcase", box: box([1560, 0, 300], [2140, 660, 680]) },
    { key: "door", box: box([-2700, 0, 830], [-2680, 1980, 1870]) },
    { key: "window-seat", box: box([2250, 0, -1850], [2700, 500, -450]) },
  ],
  freeAir: box([-2200, 820, -1450], [2200, 2550, 3550]),
  changes: [
    { key: "window", before: box([2700, 870, -1750], [2762, 900, -550]), after: box([2700, 870, -1750], [2762, 1910, -550]) },
    { key: "fire", before: box([-400, 250, -2330], [400, 730, -2060]), after: box([-440, 250, -2360], [440, 790, -2080]) },
    { key: "candle", before: box([778, 1345, -1932], [822, 1645, -1888]), after: box([772, 1345, -1938], [828, 1545, -1882]) },
    { key: "chair", before: box([780, 0, -1020], [1420, 800, -380]), after: box([880, 0, -840], [1520, 800, -200]) },
    { key: "coverlet", before: box([-2300, 260, -1470], [-1920, 490, -1090]), after: box([-2300, 260, -1470], [-1920, 510, -1090]) },
    { key: "rug", before: box([-1100, 0, 340], [-940, 12, 500]), after: box([-1100, 0, 340], [-940, 26, 500]) },
    { key: "print", before: box([-2150, 1380, -2400], [-1750, 1900, -2375]), after: box([-2190, 1365, -2400], [-1710, 1915, -2375]) },
  ],
} satisfies Scene;
