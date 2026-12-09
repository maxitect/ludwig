import type { Box } from "../../schema";
import {
  arcBand,
  block,
  cushion,
  cylinder,
  facing,
  mound,
  pane,
  type Piece,
  place,
  slab,
  type Span,
  thread,
} from "./build";
import { scene } from "./scene";

const change = (key: string) => {
  const found = scene.changes.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`no change "${key}"`);
  return found;
};
const middle = ({ min, max }: Box) => [(min.x + max.x) / 2, (min.z + max.z) / 2] as const;

const BREAST = { x: 1200, front: -2000 } as const;
const FIRE = { x: 550, low: 240, high: 768, back: -2360 } as const;
const SHELF = { low: 1260, high: 1310 } as const;
const BAND = { low: 1980, high: 2060 } as const;
const CEILING = 2700;
const COURSE = 88;

/** Roman brick: a long, low unit, its bed joints raked deep and its head joints flush. */
const BRICK = 300;

/**
 * The masonry's joints on the breast's face and ends: `beds`, the raked horizontals that carry the room's line, and
 * `heads`, the flush verticals, broken to bond, that only say it is brick.
 */
export function joints() {
  const beds: number[] = [];
  const heads: number[] = [];
  const face = BREAST.front + 1;
  const open = (y: number) => y < FIRE.high + 80;
  for (let y = FIRE.low, row = 0; y < CEILING; y += COURSE, row++) {
    if (y > FIRE.low) {
      if (open(y)) beds.push(-BREAST.x, y, face, -650, y, face, 650, y, face, BREAST.x, y, face);
      else beds.push(-BREAST.x, y, face, BREAST.x, y, face);
      beds.push(-BREAST.x - 1, y, -2400, -BREAST.x - 1, y, BREAST.front, BREAST.x + 1, y, -2400, BREAST.x + 1, y, BREAST.front);
    }
    const top = Math.min(y + COURSE, CEILING);
    for (let x = -BREAST.x + (row % 2 ? BRICK / 2 : BRICK); x < BREAST.x; x += BRICK) {
      if (open(y) && x > -660 && x < 660) continue;
      heads.push(x, y, face, x, top, face);
    }
  }
  return { beds, heads };
}

/** The lines where the walls meet each other and the ceiling. */
export function corners(): number[] {
  const { min, max } = scene.bounds;
  const [left, right, back, top] = [min.x + 3, max.x - 3, min.z + 3, CEILING - 3];
  return [
    left, 0, back, left, top, back,
    right, 0, back, right, top, back,
    left, top, back, right, top, back,
    left, top, back, left, top, max.z,
    right, top, back, right, top, max.z,
  ];
}

function hearth(): Piece[] {
  const { x, front } = BREAST;
  return [
    block([-x, FIRE.low, -2400, -FIRE.x, FIRE.high, front], "stone"),
    block([FIRE.x, FIRE.low, -2400, x, FIRE.high, front], "stone"),
    block([-x, FIRE.high, -2400, x, CEILING, front], "stone"),
    block([-650, FIRE.high, front, 650, FIRE.high + 80, front + 18], "ivory"),
    block([-FIRE.x, FIRE.low, FIRE.back - 40, FIRE.x, FIRE.high, FIRE.back], "ink"),
    block([-FIRE.x, FIRE.low, FIRE.back, -FIRE.x + 20, FIRE.high, front], "ink"),
    block([FIRE.x - 20, FIRE.low, FIRE.back, FIRE.x, FIRE.high, front], "ink"),
    block([-FIRE.x, FIRE.high - 20, FIRE.back, FIRE.x, FIRE.high, front], "ink"),
    block([-FIRE.x + 20, FIRE.low, FIRE.back, FIRE.x - 20, FIRE.low + 10, front], "ink"),
    block([-1520, 200, front, 1520, 240, -1480], "stone"),
    block([-1500, 0, front, 1500, 200, -1500], "stone"),
    block([-1500, 0, -2400, -x, 240, front], "stone"),
    block([x, 0, -2400, 1500, 240, front], "stone"),
    ...[-300, 300].flatMap((at) => [
      block([at - 20, 250, -2110, at + 20, 430, -2070], "ink"),
      block([at - 12, 250, -2330, at + 12, 290, -2070], "ink"),
      block([at - 30, 430, -2105, at + 30, 450, -2075], "ink"),
    ]),
  ];
}

function cabinet(x1: number, x2: number): Piece[] {
  const doors = 2;
  const width = (x2 - x1) / doors;
  return [
    block([x1, 0, -2400, x2, 80, -2060], "ink"),
    block([x1, 80, -2400, x2, 720, -2000], "walnut"),
    block([x1, 720, -2400, x2, 750, -1980], "walnut"),
    ...Array.from({ length: doors }, (_, i) =>
      block([x1 + i * width + 4, 90, -2000, x1 + (i + 1) * width - 4, 710, -1984], "walnut", "y"),
    ),
    ...Array.from({ length: doors }, (_, i) => {
      const pull = i === 0 ? x1 + (i + 1) * width - 60 : x1 + i * width + 40;
      return block([pull, 560, -1984, pull + 20, 700, -1972], "walnut", "y");
    }),
  ];
}

function casework(): Piece[] {
  const { x } = BREAST;
  return [
    ...cabinet(-2700, -1500),
    ...cabinet(1500, 2700),
    block([-2700, SHELF.low, -2400, -x, SHELF.high, -2180], "walnut"),
    block([x, SHELF.low, -2400, 2700, SHELF.high, -2180], "walnut"),
    block([-x - 20, SHELF.low, -2400, x + 20, SHELF.high, -1820], "walnut"),
    block([-2700, BAND.low, -2400, -x, BAND.high, -2375], "walnut"),
    block([x, BAND.low, -2400, 2700, BAND.high, -2375], "walnut"),
    block([-2700, 0, -2400, -x, 100, -2380], "walnut"),
    block([x, 0, -2400, 2700, 100, -2380], "walnut"),
  ];
}

/**
 * The ceiling's walnut strips and the trim along the side walls. They cast no shadow: the key light stands below the
 * ceiling, and on a side wall the hard shadow of a long trim is lit so obliquely that its edge breaks into steps.
 */
export function quietPieces(): Piece[] {
  return [
    block([-2700, BAND.low, -2375, -2675, BAND.high, 3600], "walnut", "z"),
    block([2675, BAND.low, -2375, 2700, BAND.high, 3600], "walnut", "z"),
    block([-2700, 0, -2380, -2680, 100, 3600], "walnut", "z"),
    block([2680, 0, -2380, 2700, 100, 3600], "walnut", "z"),
    ...[-1400, -200, 1000, 2200].map((z) => block([-2700, CEILING - 30, z - 40, 2700, CEILING, z + 40], "walnut")),
    block([-2700, CEILING - 30, -2400, 2700, CEILING, -2320], "walnut"),
  ];
}

function books(): Piece[] {
  const spines: [number, number, Piece["finish"]][] = [
    [36, 250, "ivory"],
    [30, 228, "red"],
    [42, 270, "stone"],
    [28, 214, "ivory"],
    [34, 240, "stone"],
  ];
  let x = -2620;
  return spines.map(([width, height, finish]) => {
    const piece = block([x, SHELF.high, -2390, x + width, SHELF.high + height, -2210], finish);
    x += width + 2;
    return piece;
  });
}

function lamp(): Piece[] {
  const [x, z] = [2100, -2200];
  return [
    block([x - 100, 750, z - 100, x + 100, 770, z + 100], "walnut"),
    block([x - 18, 770, z - 18, x + 18, 1130, z + 18], "walnut", "y"),
    block([x - 150, 880, z - 150, x + 150, 895, z + 150], "walnut"),
    cushion([x - 140, 985, z - 140, x + 140, 1130, z + 140], "ivory", 6),
    block([x - 180, 1130, z - 180, x + 180, 1148, z + 180], "walnut"),
  ];
}

function bed(): Piece[] {
  return [
    block([-2700, 0, -1700, -2680, 1100, 100], "walnut", "z"),
    block([-2700, 1100, -1750, -2550, 1130, 150], "walnut", "z"),
    block([-2620, 0, -1400, -740, 80, -100], "ink"),
    block([-2680, 80, -1460, -680, 300, -40], "walnut"),
    block([-2670, 300, -1450, -690, 470, -50], "ivory"),
    cushion([-2640, 470, -1390, -2330, 590, -770], "ivory", 40),
    cushion([-2640, 470, -720, -2330, 590, -100], "ivory", 40),
    block([-1010, 286, -1472, -998, 494, -28], "ink"),
    block([-980, 286, -1472, -968, 494, -28], "ink"),
  ];
}

/** The coverlet, from the pillows to the foot, hanging to the frame at the sides; altered, its room-side corner is turned back. */
function coverlet(altered: boolean): Piece[] {
  const { before } = change("coverlet");
  const [x1, z2] = [before!.min.x, before!.max.z];
  const leg = before!.max.x - before!.min.x;
  const [foot, back] = [-680, -1470];
  if (!altered) return [slab([[x1, back], [foot, back], [foot, z2], [x1, z2]], 290, 200, "stone")];
  return [
    slab([[x1, back], [foot, back], [foot, z2], [x1 + leg, z2], [x1, z2 - leg]], 290, 200, "stone"),
    slab([[x1 + leg, z2], [x1, z2 - leg], [x1 + leg, z2 - leg]], 490, 14, "stone"),
  ];
}

function nightTable(): Piece[] {
  const [x, z] = [-2460, 300];
  return [
    block([-2640, 0, 140, -2290, 80, 460], "ink"),
    block([-2680, 80, 100, -2250, 500, 500], "walnut"),
    block([-2660, 320, 500, -2270, 480, 512], "walnut"),
    block([x - 60, 500, z - 60, x + 60, 515, z + 60], "walnut"),
    block([x - 10, 515, z - 10, x + 10, 720, z + 10], "walnut", "y"),
    cushion([x - 100, 700, z - 100, x + 100, 840, z + 100], "ivory", 6),
    block([x - 120, 840, z - 120, x + 120, 855, z + 120], "walnut"),
  ];
}

function table(): Piece[] {
  return [
    block([-700, 330, -1280, 500, 360, -720], "walnut"),
    block([-600, 0, -1200, -520, 330, -800], "walnut", "y"),
    block([320, 0, -1200, 400, 330, -800], "walnut", "y"),
    block([-520, 60, -1180, 320, 80, -820], "walnut"),
  ];
}

const LEAVES = [-1750, -1150] as const;
const GLASS = 2636;

/** One leaf's art glass: a border, a stem and a square at the head, with two of Wright's red squares. */
function leaf(z0: number): Piece[] {
  const pieces: Piece[] = [];
  const came = (z1: number, y1: number, z2: number, y2: number) => pieces.push(block([GLASS - 5, y1 - 2, z1 - 2, GLASS + 5, y2 + 2, z2 + 2], "ivory"));
  const [zi, zo, yb, yt] = [z0 + 40, z0 + 560, 940, 1920];
  const m = (zi + zo) / 2;
  came(zi + 50, yb + 50, zi + 58, yt - 50);
  came(zo - 58, yb + 50, zo - 50, yt - 50);
  came(zi + 50, yb + 50, zo - 50, yb + 58);
  came(zi + 50, yt - 58, zo - 50, yt - 50);
  came(m - 34, yb + 58, m - 26, yt - 300);
  came(m + 26, yb + 58, m + 34, yt - 300);
  for (const y of [yb + 300, yb + 600]) {
    came(zi + 58, y, m - 34, y + 8);
    came(m + 34, y, zo - 58, y + 8);
  }
  came(m - 90, yt - 300, m + 90, yt - 292);
  came(m - 90, yt - 130, m + 90, yt - 122);
  came(m - 90, yt - 292, m - 82, yt - 130);
  came(m + 82, yt - 292, m + 90, yt - 130);
  for (const y of [yt - 233, yb + 282]) pieces.push(block([GLASS - 3, y, m - 22, GLASS + 3, y + 44, m + 22], "red"));
  pieces.push(
    block([GLASS - 15, 900, z0, GLASS + 15, 1960, z0 + 40], "walnut", "y"),
    block([GLASS - 15, 900, z0 + 560, GLASS + 15, 1960, z0 + 600], "walnut", "y"),
    block([GLASS - 15, 900, z0 + 40, GLASS + 15, 940, z0 + 560], "walnut", "z"),
    block([GLASS - 15, 1920, z0 + 40, GLASS + 15, 1960, z0 + 560], "walnut", "z"),
  );
  return pieces;
}

function window(): Piece[] {
  return [
    block([2560, 1960, -1790, 2700, BAND.low, -510], "walnut", "z"),
    block([2560, 880, -1790, 2700, 1960, -1750], "walnut", "y"),
    block([2560, 880, -550, 2700, 1960, -510], "walnut", "y"),
    block([2530, 860, -1820, 2700, 900, -480], "walnut", "z"),
    pane([[-1750, 900], [-550, 900], [-550, 1960], [-1750, 1960]], 2690, "ink"),
    ...LEAVES.flatMap(leaf),
    block([2290, 0, -1810, 2700, 80, -490], "ink"),
    block([2250, 80, -1850, 2700, 420, -450], "walnut", "z"),
    cushion([2270, 420, -1830, 2690, 500, -470], "ivory", 20),
  ];
}

/** Frost over the meeting stiles and in the lower corners, and the drift outside along the foot of both leaves. */
function snow(altered: boolean): Piece[] {
  if (!altered) return [];
  const frost = (cz: number, cy: number, rz: number, ry: number, seed: number) => {
    const points: [number, number][] = [];
    for (let i = 0; i < 28; i++) {
      const t = (i / 28) * Math.PI * 2;
      const reach = i % 2 ? 0.55 + 0.15 * Math.sin(seed * i) : 1;
      points.push([cz + rz * reach * Math.cos(t), cy + ry * reach * Math.sin(t)]);
    }
    return pane(points, GLASS - 8, "ivory");
  };
  const { after } = change("window");
  const [z1, z2] = [after!.min.z, after!.max.z];
  const drift: [number, number][] = [[z1, 900]];
  for (let i = 0; i <= 24; i++) {
    const z = z1 + ((z2 - z1) * i) / 24;
    drift.push([z, 1050 + 20 * Math.sin((i / 24) * Math.PI * 2.2) + 18 * Math.sin((i / 24) * Math.PI)]);
  }
  drift.push([z2, 900]);
  return [
    frost(-1150, 1420, 150, 320, 3.1),
    frost(-1690, 990, 120, 80, 1.7),
    frost(-610, 990, 120, 80, 2.3),
    pane(drift, 2670, "ivory"),
    pane(drift, 2650, "ivory"),
  ];
}

/** The logs laid at ten; in the morning a deep bed of ash, two burnt ends and a still thread of smoke. */
function fire(altered: boolean): Piece[] {
  if (!altered) {
    return [
      cylinder({ x: 0, y: 330, z: -2220, radius: 55, length: 760, along: "x" }, "walnut"),
      cylinder({ x: 0, y: 330, z: -2100, radius: 50, length: 700, along: "x" }, "walnut"),
      cylinder({ x: 30, y: 420, z: -2160, radius: 48, length: 640, along: "x" }, "walnut"),
    ];
  }
  return [
    mound({ x: 0, y: 250, z: -2210, width: 880, height: 120, depth: 230 }, "stone"),
    cylinder({ x: -330, y: 300, z: -2170, radius: 40, length: 170, along: "x" }, "ink"),
    cylinder({ x: 340, y: 295, z: -2230, radius: 36, length: 150, along: "x" }, "ink"),
    thread(
      [
        [-40, 350, -2200],
        [-10, 440, -2220],
        [-60, 540, -2250],
        [10, 630, -2280],
        [-20, 750, -2320],
      ],
      7,
      "ivory",
    ),
  ];
}

function candle(altered: boolean): Piece[] {
  const { before, after } = change("candle");
  const [x, z] = middle(before!);
  const top = (altered ? after! : before!).max.y;
  return [
    cylinder({ x, y: SHELF.high, z, radius: 45, length: 35 }, "walnut"),
    cylinder({ x, y: SHELF.high + 35, z, radius: 16, length: top - SHELF.high - 35 - 12 }, "ivory"),
    ...(altered ? [cylinder({ x, y: SHELF.high + 35, z, radius: 24, length: 6 }, "ivory")] : []),
    cylinder({ x, y: top - 12, z, radius: 2.5, length: 12, segments: 8 }, "ink"),
  ];
}

/** Wright's barrel chair: a slatted half-drum round a round seat, its back to the hearth. */
function chair(altered: boolean): Piece[] {
  const { before, after } = change("chair");
  const [x, z] = middle(altered ? after! : before!);
  const pieces: Piece[] = [
    arcBand({ inner: 270, outer: 310, from: 0, to: 360, y: 300, height: 100 }, "walnut"),
    arcBand({ inner: 270, outer: 310, from: 95, to: 265, y: 720, height: 70 }, "walnut"),
    cylinder({ x: 0, y: 380, z: 0, radius: 275, length: 20 }, "walnut"),
    cushion([-250, 400, -250, 250, 460, 250], "ivory", 30),
    ...[45, 135, 225, 315].map((degrees) => {
      const t = (degrees * Math.PI) / 180;
      return block([255 * Math.sin(t) - 20, 0, 255 * Math.cos(t) - 20, 255 * Math.sin(t) + 20, 300, 255 * Math.cos(t) + 20], "walnut", "y");
    }),
  ];
  for (let i = 0; i <= 12; i++) {
    const t = ((100 + (160 * i) / 12) * Math.PI) / 180;
    pieces.push(block([290 * Math.sin(t) - 11, 400, 290 * Math.cos(t) - 11, 290 * Math.sin(t) + 11, 720, 290 * Math.cos(t) + 11], "walnut", "y"));
  }
  return place(pieces, { at: [x, 0, z], yaw: altered ? -35 : -60 });
}

const RUG: Span = [-1100, 0, -1400, 1500, 12, 500];

/** The rug: an ivory field in a paper-shade border, with a red square inside each corner. */
function rug(): Piece[] {
  const [x1, , z1, x2, y2, z2] = RUG;
  const lay = (span: [number, number, number, number], finish: Piece["finish"]) =>
    block([span[0], y2, span[1], span[2], y2 + 1, span[3]], finish);
  const pieces: Piece[] = [];
  const inset = 90;
  const band = 70;
  pieces.push(
    lay([x1 + inset, z1 + inset, x2 - inset, z1 + inset + band], "stone"),
    lay([x1 + inset, z2 - inset - band, x2 - inset, z2 - inset], "stone"),
    lay([x1 + inset, z1 + inset + band, x1 + inset + band, z2 - inset - band], "stone"),
    lay([x2 - inset - band, z1 + inset + band, x2 - inset, z2 - inset - band], "stone"),
  );
  const red = inset + band + 60;
  for (const [cx, cz] of [[x1 + red, z1 + red], [x2 - red, z1 + red], [x1 + red, z2 - red], [x2 - red, z2 - red]]) {
    const sx = cx < 0 ? 1 : -1;
    const sz = cz < -650 ? 1 : -1;
    pieces.push(lay([Math.min(cx, cx + sx * 110), Math.min(cz, cz + sz * 110), Math.max(cx, cx + sx * 110), Math.max(cz, cz + sz * 110)], "red"));
  }
  return [slab([[x1, z1], [x2, z1], [x2, z2], [x1, z2]], 0, y2, "ivory"), ...pieces];
}

/** Altered, the rug's front corner is turned over onto itself, its paper-shade back up, and the floor shows where it lay. */
function rugCorner(altered: boolean): { pieces: Piece[]; bare: (readonly [number, number])[] | null } {
  if (!altered) return { pieces: [], bare: null };
  const { before } = change("rug");
  const [x1, z2] = [before!.min.x, before!.max.z];
  const leg = before!.max.x - before!.min.x;
  return {
    pieces: [slab([[x1 + leg, z2], [x1, z2 - leg], [x1 + leg, z2 - leg]], RUG[4] + 1, 12, "stone")],
    bare: [[x1 - 2, z2 + 2], [x1 + leg, z2 + 2], [x1 - 2, z2 - leg]],
  };
}

/** The print: a walnut frame, an ivory mat, a paper-shade ground with a hill in ink and a red sun. Altered, it hangs crooked from its nail. */
function print(altered: boolean): Piece[] {
  const { before } = change("print");
  const { min, max } = before!;
  const [x1, y1, x2, y2] = [min.x, min.y, max.x, max.y];
  const front = max.z;
  const frame = 26;
  const pieces: Piece[] = [
    block([x1, y1, min.z, x2, y1 + frame, front], "walnut"),
    block([x1, y2 - frame, min.z, x2, y2, front], "walnut"),
    block([x1, y1 + frame, min.z, x1 + frame, y2 - frame, front], "walnut", "y"),
    block([x2 - frame, y1 + frame, min.z, x2, y2 - frame, front], "walnut", "y"),
    block([x1 + frame, y1 + frame, min.z, x2 - frame, y2 - frame, front - 12], "ivory"),
    facing([[x1 + 70, y1 + 90], [x2 - 70, y1 + 90], [x2 - 70, y2 - 70], [x1 + 70, y2 - 70]], front - 11, "stone"),
    facing(
      [[x1 + 70, y1 + 90], [x1 + 70, y1 + 200], [x1 + 150, y1 + 260], [x1 + 210, y1 + 230], [x1 + 280, y1 + 300], [x2 - 70, y1 + 180], [x2 - 70, y1 + 90]],
      front - 10,
      "ink",
    ),
  ];
  const sun = cylinder({ x: (x1 + x2) / 2 + 40, y: y2 - 170, z: front - 10, radius: 36, length: 1, along: "z" }, "red");
  pieces.push(sun);
  if (!altered) return pieces;
  return place(pieces, { at: [0, 0, 0], roll: { pivot: [(x1 + x2) / 2, y2 + 30, front], degrees: 4 } });
}

/** Everything that is the same in both rooms. */
export function fixedPieces(): Piece[] {
  return [...hearth(), ...casework(), ...books(), ...lamp(), ...bed(), ...nightTable(), ...table(), ...window(), ...rug()];
}

/** Each change's pieces in one room, by the change's key. */
export function changedPieces(altered: boolean) {
  const corner = rugCorner(altered);
  return {
    pieces: {
      window: snow(altered),
      fire: fire(altered),
      candle: candle(altered),
      chair: chair(altered),
      coverlet: coverlet(altered),
      rug: corner.pieces,
      print: print(altered),
    } satisfies Record<string, Piece[]>,
    bareFloor: corner.bare,
  };
}

/** Planes that catch the key light's shadow on the furniture's lit tops and faces. */
export const CATCHERS: Span[] = [
  [-BREAST.x, FIRE.high + 80, BREAST.front + 2, BREAST.x, CEILING, BREAST.front + 2],
  [-BREAST.x, FIRE.low, BREAST.front + 2, -650, FIRE.high + 80, BREAST.front + 2],
  [650, FIRE.low, BREAST.front + 2, BREAST.x, FIRE.high + 80, BREAST.front + 2],
  [-1520, 241, -2400, 1520, 241, -1480],
  [-2700, SHELF.high + 1, -2400, -BREAST.x, SHELF.high + 1, -2180],
  [BREAST.x, SHELF.high + 1, -2400, 2700, SHELF.high + 1, -2180],
  [-BREAST.x - 20, SHELF.high + 1, -2000, BREAST.x + 20, SHELF.high + 1, -1820],
  [-2700, 751, -2400, -1500, 751, -1980],
  [1500, 751, -2400, 2700, 751, -1980],
  [RUG[0], RUG[4] + 2, RUG[2], RUG[3], RUG[4] + 2, RUG[5]],
  [-700, 361, -1280, 500, 361, -720],
];
