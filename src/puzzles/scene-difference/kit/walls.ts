import type { Plan } from "../schema";
import { block, mapped, type Piece, place, type Span, wall } from "./build";
import { BAND, CEILING, ceilingLight, WALL } from "./shell";

/** The back wall's face, where every room's z starts. */
export const BACK = -2400;

/** A part of a wall that something is built into: a hole through it, and the run its skirting and band leave out. */
export type Opening = {
  hole?: readonly [number, number, number, number];
  skirting?: readonly [number, number];
  band?: readonly [number, number];
};

/** The four walls: which way each one's own +z faces in the room, where its middle stands, and how long it is. */
const wallsOf = ({ width, depth }: Pick<Plan, "width" | "depth">) => {
  const middle = BACK + depth / 2;
  return [
    { yaw: 0, at: [0, 0, BACK], length: width },
    { yaw: 90, at: [-width / 2, 0, middle], length: depth },
    { yaw: -90, at: [width / 2, 0, middle], length: depth },
    { yaw: 180, at: [0, 0, BACK + depth], length: width },
  ] as const;
};

/** What is left of a run from `from` to `to` once the gaps are taken out. */
function between(from: number, to: number, gaps: readonly (readonly [number, number])[]) {
  const runs: [number, number][] = [];
  let at = from;
  for (const [a, b] of gaps.toSorted((p, q) => p[0] - q[0])) {
    if (a > at) runs.push([at, Math.min(a, to)]);
    at = Math.max(at, b);
  }
  if (at < to) runs.push([at, to]);
  return runs.filter(([a, b]) => b - a > 1);
}

/** The walnut between a wall's skirting and its band over some runs: a panelled dado up to `dado`, upright battens, or none. */
function panelling(trim: Plan["trim"], runs: readonly [number, number][], dado: number): Piece[] {
  if (trim === "plain") return [];
  return runs.flatMap(([from, to]) => {
    const bays = Math.max(1, Math.round((to - from) / (trim === "dado" ? 460 : 760)));
    const upright = (width: number, low: number, high: number, back: number, front: number) =>
      Array.from({ length: bays + 1 }, (_, i) => {
        const x = Math.min(to - width, Math.max(from, from + (i * (to - from)) / bays - width / 2));
        return block([x, low, back, x + width, high, front], "walnut", "y");
      });
    if (trim === "battens") return upright(36, 100, BAND.low, 0, 16);
    return [
      block([from, 100, 0, to, dado, 10], "walnut", "y"),
      ...upright(40, 100, dado, 10, 20),
      block([from, dado - 60, 10, to, dado, 20], "walnut"),
      block([from, dado, 0, to, dado + 30, 34], "walnut"),
    ];
  });
}

/**
 * A generated room's shell from its plan: an oak floor, a plaster ceiling with walnut strips and two lights, and four
 * plaster walls with a skirting, the datum band and the plan's panelling, each opening cut through its wall. `front` is
 * what the back wall adds in front of its plaster, which casts and takes the key light's shadow; the side walls' trim
 * casts none, as in Room 12.
 */
export function wallsAndTrim(plan: Pick<Plan, "width" | "depth" | "trim">, openings: readonly (Opening & { at: readonly [number, number, number]; yaw: number })[]) {
  const { width, depth, trim } = plan;
  const plaster = (piece: Piece) => mapped(piece, { size: [1400, 1400] });
  const quiet: Piece[] = [
    mapped(block([-width / 2, -20, BACK, width / 2, 0, BACK + depth], "oak"), { size: [1600, 1600] }),
    plaster(block([-width / 2, CEILING, BACK, width / 2, CEILING + 20, BACK + depth], "plaster")),
    ...[1000, 2200, 3400, 4600].filter((z) => z < depth - 300).map((z) => block([-width / 2, CEILING - 30, BACK + z - 40, width / 2, CEILING, BACK + z + 40], "walnut")),
    block([-width / 2, CEILING - 30, BACK, width / 2, CEILING, BACK + 80], "walnut"),
    ...[-1, 1].flatMap((side) => place(ceilingLight(), { at: [side * Math.round(width * 0.2), 0, -700] })),
  ];
  const front: Piece[] = [];
  for (const { yaw, at, length } of wallsOf(plan)) {
    const own = openings
      .filter((opening) => (opening.yaw + 360) % 360 === (yaw + 360) % 360 && Math.abs(yaw % 180 === 0 ? opening.at[2] - at[2] : opening.at[0] - at[0]) < 1)
      .map((opening) => {
        const along = yaw === 0 ? opening.at[0] - at[0] : yaw === 180 ? at[0] - opening.at[0] : yaw === 90 ? at[2] - opening.at[2] : opening.at[2] - at[2];
        const shift = (run?: readonly [number, number]) => run && ([run[0] + along, run[1] + along] as const);
        const { hole } = opening;
        return {
          hole: hole && ([hole[0] + along, hole[1], hole[2] + along, hole[3]] as const),
          skirting: shift(opening.skirting),
          band: shift(opening.band),
        };
      });
    const holes = own.flatMap(({ hole }) => (hole ? [hole] : []));
    const skirtingGaps = own.flatMap(({ skirting }) => (skirting ? [skirting] : []));
    const bandGaps = own.flatMap(({ band }) => (band ? [band] : []));
    const stand = { at, yaw };
    quiet.push(...place([plaster(wall({ length, height: CEILING, thick: WALL, holes }, "plaster"))], stand));
    const line = (low: number, high: number, thick: number, gaps: readonly (readonly [number, number])[]) =>
      between(-length / 2, length / 2, gaps).map(([a, b]) => block([a, low, 0, b, high, thick] satisfies Span, "walnut"));
    const windows = holes.filter(([, y1]) => y1 > 0).map(([x1, , x2]) => [x1 - 72, x2 + 72] as const);
    const outside = (gaps: readonly (readonly [number, number])[]) => between(-length / 2, length / 2, gaps);
    const trimmed = [
      ...line(0, 100, 24, skirtingGaps),
      ...line(BAND.low, BAND.high, 25, bandGaps),
      ...panelling(trim, outside([...skirtingGaps, ...windows]), 900),
      // A dado runs on under a window, below its apron.
      ...(trim === "dado" ? panelling(trim, windows.map(([a, b]) => [a, b]), 726) : []),
    ];
    (yaw === 0 ? front : quiet).push(...place(trimmed, stand));
  }
  return { quiet, front };
}
