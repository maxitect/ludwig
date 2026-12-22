import { lineOfSight, visibleCells } from "./visibility";

type Cell = { row: number; col: number };

const grid = (lines: string[]) => ({
  rows: lines.length,
  cols: lines[0].length,
  isBlocked: (row: number, col: number) => lines[row]?.[col] === "#",
});

const far = { from: { row: 1, col: 0 }, to: { row: 0, col: 2 } };
const diagonal = { from: { row: 1, col: 0 }, to: { row: 0, col: 1 } };

/** The corner cases of the sightlines rule, drawn beside it. `#` is a pillar. */
export const PILLAR_CASES = [
  { caption: "Seen: a clear line", lines: ["...", "..#"], ...far },
  { caption: "Hidden: any clip blocks", lines: ["...", ".#."], ...far },
  { caption: "Seen: past one corner", lines: ["#..", "..."], ...diagonal },
  { caption: "Hidden: between two corners", lines: ["#..", ".#."], ...diagonal },
].map((example) => ({ ...example, seen: lineOfSight(grid(example.lines), example.from, example.to) }));

/** One camera's view, drawn beside the CCTV maze's rule: walls stop the walker and not the camera. */
export const CAMERA_CASE = (() => {
  const camera = { row: 3, col: 1, facing: "ne", fovDeg: 90, rangeCells: 3 } as const;
  const seen: Cell[] = visibleCells(grid(["....", "....", "....", "...."]), {
    ...camera,
    fov_deg: camera.fovDeg,
    range_cells: camera.rangeCells,
  });
  return { rows: 4, cols: 4, camera, seen, wall: { x1: 2, y1: 1, x2: 2, y2: 3 } };
})();
