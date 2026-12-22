/**
 * T293: the published cells that would change sides if a line touching a pillar's corner were blocked (SPEC §2.3).
 * The maze is not measured: its cameras see through walls and it has no pillars, so no line can graze anything.
 */
import { readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { visibleCells } from "../../src/puzzles/_shared/visibility";
import type { Content } from "../../src/puzzles/sightlines/schema";

type Cell = { row: number; col: number };

/** Whether the segment between two cell middles meets the closed square of a cell, in doubled integer units. */
function touches(from: Cell, to: Cell, pillar: Cell) {
  const [ax, ay, bx, by] = [from.col, from.row, to.col, to.row].map((n) => n * 2);
  const [px, py] = [pillar.col * 2, pillar.row * 2];
  if (Math.max(ax, bx) < px - 1 || Math.min(ax, bx) > px + 1) return false;
  if (Math.max(ay, by) < py - 1 || Math.min(ay, by) > py + 1) return false;
  const sides = [-1, 1].flatMap((dx) => [-1, 1].map((dy) => Math.sign((bx - ax) * (py + dy - ay) - (by - ay) * (px + dx - ax))));
  return !(sides.every((s) => s > 0) || sides.every((s) => s < 0));
}

const dir = path.resolve("content/sightlines");
for (const file of readdirSync(dir).filter((f) => f.endsWith(".ts")).sort()) {
  const { content } = (await import(pathToFileURL(path.join(dir, file)).href)) as { content: Content };
  const rows = content.grid.length;
  const cols = content.grid[0].length;
  const pillars = content.grid.flatMap((line, row) => [...line].flatMap((ch, col) => (ch === "#" ? [{ row, col }] : [])));
  const grid = { rows, cols, isBlocked: (row: number, col: number) => content.grid[row][col] === "#" };
  const seen = new Map<string, boolean>();
  for (const observer of content.observers) {
    for (const cell of visibleCells(grid, { ...observer, fov_deg: observer.fovDeg })) {
      const strict = !pillars.some((pillar) => touches(observer, cell, pillar));
      const id = `r${cell.row + 1}c${cell.col + 1}`;
      seen.set(id, (seen.get(id) ?? false) || strict);
    }
  }
  const flips = [...seen].filter(([, strict]) => !strict).map(([id]) => id).sort();
  console.log(`sightlines/${file.replace(".ts", "")}: ${flips.length} flip${flips.length ? ` (${flips.join(", ")})` : ""}`);
}
console.log("cctv-maze: 0 flips by construction (walls do not block a camera's view)");
