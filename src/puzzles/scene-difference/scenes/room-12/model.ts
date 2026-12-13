import type { Box } from "../../schema";
import {
  arcBand,
  block,
  cone,
  cushion,
  cylinder,
  facing,
  mapped,
  mound,
  pane,
  type Piece,
  place,
  slab,
  type Span,
  thread,
  tongue,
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
export const BAND = { low: 1980, high: 2060 } as const;
const CEILING = 2700;
const WINDOW = { z1: -1750, z2: -550, y1: 900, y2: 1960 } as const;
/** The right wall's inner and outer faces: a solid wall the window is set into, not a skin it is stuck on. */
const RIGHT = { inner: 2700, outer: 2960 } as const;
/** The left wall's inner and outer faces, deep enough to give the door a reveal. */
const LEFT = { inner: -2700, outer: -2900 } as const;
/** The door's opening in the left wall: its frame's 70 mm head stands flush under the band, as the window's head does. */
const DOOR = { z1: 900, z2: 1800, top: BAND.low - 70 } as const;
/** The firebox's lining: brick blackened by fires. */
const LINING = 40;
/** The balcony outside the window: its deck under deep snow, and its rail along the edge. */
const BALCONY = { edge: 3960, deck: 860, rail: 1300, z1: -4600, z2: 600 } as const;
/** The near fell and the far one, each a snowfield standing `x` off with its ridge, a height at each z. */
const FELLS = {
  near: { x: 8000, ridge: (z: number) => 1350 + 380 * Math.sin(z / 2300) + 190 * Math.sin(z / 870 + 1) },
  far: { x: 12500, ridge: (z: number) => 2900 + 520 * Math.sin(z / 4100 + 2) + 210 * Math.sin(z / 1300) },
} as const;
/** Firs along each ridge, by z and height, so some stand in every view through the window. */
const FIRS = {
  near: [[-10500, 1700], [-9200, 1500], [-5700, 1900], [-4000, 1300], [-2500, 1700], [-400, 1500], [1900, 1600]],
  far: [[-19000, 1400], [-16300, 1200], [-12100, 1400], [-9500, 1300], [-7000, 1100], [-3600, 1400], [-1100, 1300], [2600, 1200], [3500, 1000]],
} as const;

/** Where the lamps' and the fire's light comes from, in scene millimetres. */
export const GLOWS = {
  lamp: [2100, 1060, -2200],
  bedside: [-2460, 770, 300],
  fire: [0, 420, -2190],
} as const;

/**
 * The room's own shell, drawn here so the right wall can have its window cut through: an oak board floor, plaster
 * walls and ceiling, and outside the window the night: the reveal in moonlight, the balcony under its snow, and beyond
 * its rail a snowfield and firs under a dark sky. None of it casts a shadow; the catchers take the furniture's.
 */
export function shellPieces(): Piece[] {
  const { min, max } = scene.bounds;
  const { z1, z2 } = WINDOW;
  const [o1, o2, sill, head] = [z1 - 40, z2 + 40, 880, BAND.low];
  const wall = (span: Span) => mapped(block(span, "plaster"), { size: [1400, 1400] });
  return [
    mapped(block([LEFT.inner, -20, min.z, RIGHT.inner, 0, max.z], "oak"), { size: [1600, 1600] }),
    wall([LEFT.inner, CEILING, min.z, RIGHT.inner, CEILING + 20, max.z]),
    wall([LEFT.inner, 0, min.z - 20, RIGHT.inner, CEILING, min.z]),
    wall([LEFT.outer, 0, min.z, LEFT.inner, CEILING, DOOR.z1]),
    wall([LEFT.outer, 0, DOOR.z2, LEFT.inner, CEILING, max.z]),
    wall([LEFT.outer, DOOR.top, DOOR.z1, LEFT.inner, CEILING, DOOR.z2]),
    wall([LEFT.inner, 0, max.z, RIGHT.inner, CEILING, max.z + 20]),
    wall([RIGHT.inner, 0, min.z, RIGHT.outer, CEILING, o1]),
    wall([RIGHT.inner, 0, o2, RIGHT.outer, CEILING, max.z]),
    wall([RIGHT.inner, 0, o1, RIGHT.outer, sill, o2]),
    wall([RIGHT.inner, head, o1, RIGHT.outer, CEILING, o2]),
    ...balcony(),
    ...night(),
    block([GLASS + 15, 860, o1 - 30, RIGHT.outer + 60, 880, o2 + 30], "stone"),
    block([GLASS + 20, sill, o1, RIGHT.outer, head, o1 + 4], "fell"),
    block([GLASS + 20, sill, o2 - 4, RIGHT.outer, head, o2], "fell"),
    block([GLASS + 20, head - 4, o1, RIGHT.outer, head, o2], "fell"),
    ...ceilingLights(),
  ];
}

/** The balcony under its snow: the deck buried to the sill, balusters standing out of it, and a ridge of snow on the rail. */
function balcony(): Piece[] {
  const { edge, deck, rail, z1, z2 } = BALCONY;
  const balusters: Piece[] = [];
  for (let z = z1 + 250; z < z2 - 100; z += 450) balusters.push(block([edge + 12, deck - 100, z, edge + 28, rail - 60, z + 16], "ink"));
  return [
    block([RIGHT.outer, 620, z1, edge + 40, deck, z2], "snow"),
    block([edge, deck - 100, z1, edge + 40, rail, z1 + 40], "ink"),
    block([edge, deck - 100, z2 - 40, edge + 40, rail, z2], "ink"),
    block([edge, rail - 60, z1, edge + 40, rail, z2], "ink"),
    block([edge - 20, rail, z1 - 20, edge + 60, rail + 70, z2 + 20], "snow"),
    ...balusters,
  ];
}

/** A fir in three tiers, snow lying on each: `base` is where it stands, half buried, behind the ridge's line. */
function fir(x: number, z: number, base: number, height: number): Piece[] {
  return [0, 1, 2].flatMap((tier) => {
    const y = base + height * (0.12 + tier * 0.28);
    const [radius, tall] = [height * (0.22 - tier * 0.06), height * (0.46 - tier * 0.08)];
    return [
      cone({ x, y, z, radius, height: tall, segments: 5 }, "ink"),
      cone({ x: x - 40, y: y + tall * 0.6, z, radius: radius * 0.44, height: tall * 0.4, segments: 5 }, "snow"),
    ];
  });
}

/**
 * The moonlit night beyond the balcony: the near fell in snow, the far one bluer, each with firs along its ridge, and a
 * moon in a dark sky. Unlit, and the same in both rooms.
 */
function night(): Piece[] {
  const fell = ({ x, ridge }: (typeof FELLS)[keyof typeof FELLS], finish: Piece["finish"]) => {
    const line: [number, number][] = [];
    for (let z = -40000; z <= 30000; z += 500) line.push([z, ridge(z)]);
    return pane([[-40000, -3000], ...line, [30000, -3000]], x, finish);
  };
  return [
    fell(FELLS.near, "snow"),
    fell(FELLS.far, "fell"),
    ...FIRS.near.flatMap(([z, height]) => fir(FELLS.near.x - 300, z, FELLS.near.ridge(z) - 200, height)),
    ...FIRS.far.flatMap(([z, height]) => fir(FELLS.far.x - 300, z, FELLS.far.ridge(z) - 150, height)),
    // Inside the camera's 30 m far plane along the most oblique sightline through the window, or the sky is clipped.
    block([13800, -6000, -40000, 13820, 16000, 30000], "sky"),
    cylinder({ x: 13700, y: 5200, z: -3000, radius: 420, length: 20, along: "x", segments: 20 }, "glow"),
  ];
}

/** Wright's ceiling lights: square walnut grilles over a lit panel, flush to the ceiling. */
function ceilingLights(): Piece[] {
  return [-1100, 1100].flatMap((x) => {
    const z = -700;
    const half = 220;
    return [
      block([x - half, CEILING - 50, z - half, x + half, CEILING, z - half + 30], "walnut"),
      block([x - half, CEILING - 50, z + half - 30, x + half, CEILING, z + half], "walnut"),
      block([x - half, CEILING - 50, z - half + 30, x - half + 30, CEILING, z + half - 30], "walnut", "z"),
      block([x + half - 30, CEILING - 50, z - half + 30, x + half, CEILING, z + half - 30], "walnut", "z"),
      block([x - 6, CEILING - 50, z - half + 30, x + 6, CEILING, z + half - 30], "walnut", "z"),
      block([x - half + 30, CEILING - 50, z - 6, x + half - 30, CEILING, z + 6], "walnut"),
      block([x - half + 30, CEILING - 40, z - half + 30, x + half - 30, CEILING - 30, z + half - 30], "glow"),
    ];
  });
}

/** Roman brick laid in long courses: the brick map stretched along the wall. */
const brick = (span: Span) => mapped(block(span, "brick"), { size: [1150, 560], origin: [-BREAST.x, FIRE.low] });

function hearth(): Piece[] {
  const { x, front } = BREAST;
  const soot = (span: Span) => mapped(block(span, "soot"), { size: [1150, 560] });
  return [
    brick([-x, FIRE.low, -2400, -FIRE.x, FIRE.high, front]),
    brick([FIRE.x, FIRE.low, -2400, x, FIRE.high, front]),
    brick([-x, FIRE.high, -2400, x, CEILING, front]),
    block([-650, FIRE.high, front, 650, FIRE.high + 80, front + 18], "stone"),
    block([-FIRE.x, FIRE.high - 12, front + 2, FIRE.x, FIRE.high, front + 18], "ink"),
    soot([-FIRE.x, FIRE.low, FIRE.back - LINING, FIRE.x, FIRE.high, FIRE.back]),
    soot([-FIRE.x, FIRE.low, FIRE.back, -FIRE.x + LINING, FIRE.high, front]),
    soot([FIRE.x - LINING, FIRE.low, FIRE.back, FIRE.x, FIRE.high, front]),
    soot([-FIRE.x, FIRE.high - LINING, FIRE.back, FIRE.x, FIRE.high, front]),
    soot([-FIRE.x + LINING, FIRE.low, FIRE.back, FIRE.x - LINING, FIRE.low + 10, front]),
    block([-1520, 200, front, 1520, 240, -1480], "stone"),
    brick([-1500, 0, front, 1500, 200, -1500]),
    brick([-1500, 0, -2400, -x, 200, front]),
    brick([x, 0, -2400, 1500, 200, front]),
    block([-1500, 200, -2400, -x, 240, front], "stone"),
    block([x, 200, -2400, 1500, 240, front], "stone"),
    ...andirons(),
    ...grate(),
    ...logBasket(),
  ];
}

/** Two andirons: an upright with a turned finial at the front, a bar running back under the grate. */
function andirons(): Piece[] {
  return [-330, 330].flatMap((at) => [
    block([at - 22, 250, -2112, at + 22, 470, -2068], "ink"),
    block([at - 13, 250, -2330, at + 13, 290, -2070], "ink"),
    cylinder({ x: at, y: 470, z: -2090, radius: 34, length: 24 }, "ink"),
    cone({ x: at, y: 494, z: -2090, radius: 26, height: 46, segments: 12 }, "ink"),
    block([at - 30, 250, -2118, at + 30, 262, -2062], "ink"),
  ]);
}

/** The grate the fire sits in, between the andirons: a basket of bars. */
function grate(): Piece[] {
  const bars: Piece[] = [];
  for (let z = -2300; z <= -2140; z += 40) bars.push(block([-300, 296, z - 7, 300, 310, z + 7], "ink"));
  for (const x of [-300, -150, 0, 150, 300]) bars.push(block([x - 7, 296, -2148, x + 7, 380, -2134], "ink"));
  bars.push(block([-300, 370, -2150, 300, 382, -2132], "ink"));
  return bars;
}

/** A log basket on the hearth's ledge, by the breast. */
function logBasket(): Piece[] {
  const [x, z] = [1350, -2180];
  return place(
    [
      arcBand({ inner: 120, outer: 135, from: 0, to: 360, y: 0, height: 220 }, "walnut"),
      cylinder({ x: 0, y: 0, z: 0, radius: 128, length: 14 }, "walnut"),
      cylinder({ x: -40, y: 250, z: 0, radius: 42, length: 320, along: "z" }, "walnut"),
      cylinder({ x: 50, y: 248, z: 10, radius: 38, length: 300, along: "z" }, "walnut"),
      cylinder({ x: 5, y: 300, z: -5, radius: 36, length: 290, along: "z" }, "walnut"),
    ],
    { at: [x, 240, z], yaw: 12 },
  );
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
    block([-2700, 0, -2380, -2680, 100, 850], "walnut", "z"),
    block([-2700, 0, 1850, -2680, 100, 3600], "walnut", "z"),
    block([2680, 0, -2380, 2700, 100, 3600], "walnut", "z"),
    block([-2680, BAND.low, 3575, 2680, BAND.high, 3600], "walnut"),
    block([-2680, 0, 3580, 2680, 100, 3600], "walnut"),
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
    [34, 240, "wool"],
  ];
  let x = -2620;
  return spines.map(([width, height, finish]) => {
    const piece = block([x, SHELF.high, -2390, x + width, SHELF.high + height, -2210], finish);
    x += width + 2;
    return piece;
  });
}

/** Christmas cards standing open on the shelf over the hearth. */
function cards(): Piece[] {
  const standing: [number, number, Piece["finish"]][] = [
    [-820, 12, "ivory"],
    [-700, -18, "red"],
    [-560, 8, "ivory"],
    [540, -10, "ivory"],
  ];
  return standing.flatMap(([x, yaw, finish]) =>
    [-28, 152].flatMap((turn) => place([block([0, 0, -1, 90, 130, 1], finish)], { at: [x, SHELF.high, -1920], yaw: yaw + turn })),
  );
}

/** A wireless set on the left cabinet: walnut case, ivory dial, a grille of slots. */
function radio(): Piece[] {
  const [x1, x2, z1, z2] = [-2560, -2160, -2340, -2140];
  const pieces: Piece[] = [
    block([x1, 750, z1, x2, 990, z2], "walnut"),
    block([x1 + 30, 800, z2, x1 + 170, 940, z2 + 4], "ivory"),
    cylinder({ x: x1 + 230, y: 860, z: z2 + 2, radius: 16, length: 14, along: "z" }, "ink"),
    cylinder({ x: x2 - 60, y: 860, z: z2 + 2, radius: 16, length: 14, along: "z" }, "ink"),
  ];
  for (let y = 900; y <= 950; y += 16) pieces.push(block([x1 + 200, y, z2, x2 - 30, y + 6, z2 + 3], "ink"));
  pieces.push(block([x1 + 80, 860, z2 + 4, x1 + 84, 930, z2 + 6], "red"));
  return pieces;
}

function lamp(): Piece[] {
  const [x, z] = [2100, -2200];
  return [
    block([x - 100, 750, z - 100, x + 100, 770, z + 100], "walnut"),
    block([x - 18, 770, z - 18, x + 18, 1130, z + 18], "walnut", "y"),
    block([x - 150, 880, z - 150, x + 150, 895, z + 150], "walnut"),
    cushion([x - 140, 985, z - 140, x + 140, 1130, z + 140], "glow", 6),
    block([x - 180, 1130, z - 180, x + 180, 1148, z + 180], "walnut"),
    facing([[x - 150, 985], [x + 150, 985], [x + 330, 770], [x - 330, 770]], -2396, "wash"),
    facing([[x - 170, 1148], [x + 170, 1148], [x + 260, 1258], [x - 260, 1258]], -2396, "wash"),
  ];
}

/** Hotel writing things on the right cabinet: a blotter, a few sheets of stationery and a pen. */
function stationery(): Piece[] {
  return [
    block([1560, 750, -2360, 1880, 756, -2080], "ink"),
    block([1600, 756, -2330, 1810, 759, -2120], "ivory"),
    block([1620, 759, -2300, 1830, 762, -2090], "ivory"),
    cylinder({ x: 1840, y: 762, z: -2200, radius: 6, length: 150, along: "z" }, "ink"),
  ];
}

/** A mirror in a walnut frame over the right cabinet. */
function mirror(): Piece[] {
  const [x1, x2, y1, y2, z] = [1760, 2440, 1400, 1880, -2400];
  return [
    block([x1, y1, z, x2, y1 + 30, z + 24], "walnut"),
    block([x1, y2 - 30, z, x2, y2, z + 24], "walnut"),
    block([x1, y1 + 30, z, x1 + 30, y2 - 30, z + 24], "walnut", "y"),
    block([x2 - 30, y1 + 30, z, x2, y2 - 30, z + 24], "walnut", "y"),
    block([x1 + 30, y1 + 30, z, x2 - 30, y2 - 30, z + 10], "stone"),
    ...place([block([-12, -160, 0, 12, 160, 3], "ivory"), block([28, -110, 0, 40, 110, 3], "ivory")], {
      at: [(x1 + x2) / 2 - 60, (y1 + y2) / 2, z + 10],
      roll: { pivot: [0, 0, 0], degrees: -40 },
    }),
  ];
}

function bed(): Piece[] {
  const linen = (span: Span, radius: number) => mapped(cushion(span, "linen", radius), { size: [420, 420] });
  return [
    block([-2700, 0, -1700, -2680, 1100, 100], "walnut", "z"),
    block([-2700, 1100, -1750, -2550, 1130, 150], "walnut", "z"),
    block([-2620, 0, -1400, -740, 80, -100], "ink"),
    block([-2680, 80, -1460, -680, 300, -40], "walnut"),
    mapped(block([-2670, 300, -1450, -690, 470, -50], "linen"), { size: [420, 420] }),
    linen([-2640, 470, -1390, -2330, 590, -770], 40),
    linen([-2640, 470, -720, -2330, 590, -100], 40),
    block([-1010, 286, -1472, -998, 494, -28], "ink"),
    block([-980, 286, -1472, -968, 494, -28], "ink"),
    mapped(block([-900, 494, -1480, -700, 530, -20], "wool"), { size: [420, 420] }),
    mapped(block([-700, 300, -1480, -684, 530, -20], "wool"), { size: [420, 420] }),
  ];
}

/** The coverlet, from the pillows to the foot, hanging to the frame at the sides; altered, its far corner is turned back. */
function coverlet(altered: boolean): Piece[] {
  const { before } = change("coverlet");
  const [x1, z1] = [before!.min.x, before!.min.z];
  const leg = before!.max.x - before!.min.x;
  const [foot, front] = [-680, -30];
  const wool = (piece: Piece) => mapped(piece, { size: [420, 420] });
  if (!altered) return [wool(slab([[x1, z1], [foot, z1], [foot, front], [x1, front]], 290, 200, "wool"))];
  return [
    wool(slab([[x1 + leg, z1], [foot, z1], [foot, front], [x1, front], [x1, z1 + leg]], 290, 200, "wool")),
    wool(slab([[x1 + leg, z1], [x1, z1 + leg], [x1 + leg, z1 + leg]], 490, 14, "wool")),
  ];
}

/** The night table: its lamp, the telephone, and the room key on its fob. */
/** A plane outline in the z-y plane at `x`, facing +x (into the room from the left wall). */
function leftWall(points: readonly (readonly [number, number])[], x: number, finish: Piece["finish"]): Piece {
  const piece = pane(points.map(([z, y]) => [-z, y] as const), 0, finish);
  piece.geometry.rotateY(Math.PI).translate(x, 0, 0);
  return piece;
}

function nightTable(): Piece[] {
  const [x, z] = [-2460, 260];
  return [
    block([-2640, 0, 140, -2290, 80, 460], "ink"),
    block([-2680, 80, 100, -2250, 500, 500], "walnut"),
    block([-2660, 320, 500, -2270, 480, 512], "walnut"),
    block([x - 60, 500, z - 60, x + 60, 515, z + 60], "walnut"),
    block([x - 10, 515, z - 10, x + 10, 720, z + 10], "walnut", "y"),
    cushion([x - 100, 700, z - 100, x + 100, 840, z + 100], "glow", 6),
    block([x - 120, 840, z - 120, x + 120, 855, z + 120], "walnut"),
    leftWall([[z - 120, 855], [z + 120, 855], [z + 250, 1220], [z - 250, 1220]], -2696, "wash"),
    leftWall([[z - 100, 700], [z + 100, 700], [z + 200, 515], [z - 200, 515]], -2696, "wash"),
    block([-2420, 500, 370, -2290, 560, 480], "ink"),
    block([-2400, 560, 390, -2310, 575, 460], "ink"),
    cylinder({ x: -2355, y: 588, z: 425, radius: 16, length: 150, along: "z" }, "ink"),
    cylinder({ x: -2355, y: 588, z: 355, radius: 24, length: 30, along: "z" }, "ink"),
    cylinder({ x: -2355, y: 588, z: 495, radius: 24, length: 30, along: "z" }, "ink"),
    block([-2620, 500, 130, -2560, 509, 190], "red"),
    block([-2600, 500, 190, -2588, 504, 250], "stone"),
  ];
}

/** The low table, with a tea tray: a pot, two cups on saucers, a milk jug. */
function table(): Piece[] {
  const top = 360;
  return [
    block([-700, 330, -1080, 500, top, -620], "walnut"),
    block([-600, 0, -1000, -520, 330, -700], "walnut", "y"),
    block([320, 0, -1000, 400, 330, -700], "walnut", "y"),
    block([-520, 60, -980, 320, 80, -720], "walnut"),
    block([-680, top, -960, -240, top + 12, -700], "walnut"),
    block([-680, top + 12, -960, -240, top + 30, -948], "walnut"),
    block([-680, top + 12, -712, -240, top + 30, -700], "walnut"),
    cushion([-640, top + 12, -900, -500, top + 140, -780], "ivory", 46),
    cylinder({ x: -505, y: top + 85, z: -840, radius: 11, length: 80, along: "x" }, "ivory"),
    cylinder({ x: -570, y: top + 140, z: -840, radius: 18, length: 16 }, "ivory"),
    ...[[-400, -900], [-330, -780]].flatMap(([x, z]) => [
      cylinder({ x, y: top + 12, z, radius: 56, length: 6 }, "ivory"),
      cylinder({ x, y: top + 18, z, radius: 36, length: 48 }, "ivory"),
    ]),
    cylinder({ x: -630, y: top + 12, z: -740, radius: 24, length: 64 }, "ivory"),
  ];
}

/** A suitcase on a walnut luggage rack, by the window seat. */
function luggage(): Piece[] {
  const [x1, x2, z1, z2] = [1560, 2140, 300, 680];
  const pieces: Piece[] = [];
  for (const x of [x1 + 20, x2 - 40]) for (const z of [z1 + 20, z2 - 40]) pieces.push(block([x, 0, z, x + 20, 430, z + 20], "walnut", "y"));
  for (const x of [x1 + 20, x2 - 40]) pieces.push(block([x, 420, z1 + 20, x + 20, 440, z2 - 20], "walnut", "z"));
  for (const z of [z1 + 60, z1 + 140, z2 - 140, z2 - 60]) pieces.push(block([x1, 440, z - 20, x2, 448, z + 20], "ink"));
  pieces.push(
    cushion([x1 + 20, 448, z1 + 30, x2 - 20, 648, z2 - 30], "wool", 20),
    block([x1 + 80, 448, z1 + 26, x1 + 120, 652, z2 - 26], "ink"),
    block([x2 - 120, 448, z1 + 26, x2 - 80, 652, z2 - 26], "ink"),
    block([(x1 + x2) / 2 - 60, 600, z2 - 32, (x1 + x2) / 2 + 60, 620, z2 - 26], "stone"),
    block([x1 + 16, 586, z1 + 26, x2 - 16, 594, z2 - 26], "ink"),
    block([(x1 + x2) / 2 - 70, 520, z2 - 30, (x1 + x2) / 2 - 56, 560, z2 - 6], "ink"),
    block([(x1 + x2) / 2 + 56, 520, z2 - 30, (x1 + x2) / 2 + 70, 560, z2 - 6], "ink"),
    cylinder({ x: (x1 + x2) / 2, y: 540, z: z2 - 12, radius: 10, length: 150, along: "x" }, "ink"),
    ...[x1 + 20, x2 - 44].flatMap((x) => [block([x, 448, z2 - 34, x + 24, 476, z2 - 22], "stone"), block([x, 620, z2 - 34, x + 24, 648, z2 - 22], "stone")]),
  );
  return pieces;
}

/** The room's door, in the left wall near the corridor, with its number. Seen from the room, +z is to the left. */
export function door(): Piece[] {
  const { z1, z2, top } = DOOR;
  const x = LEFT.inner;
  const leaf = x - 70;
  const pieces: Piece[] = [
    block([leaf - 40, 0, z1, leaf, top, z2], "walnut", "y"),
    block([x, 0, z1 - 70, x + 20, top + 70, z1], "walnut", "y"),
    block([x, 0, z2, x + 20, top + 70, z2 + 70], "walnut", "y"),
    block([x, top, z1 - 70, x + 20, top + 70, z2 + 70], "walnut", "z"),
    block([leaf, 980, z2 - 120, leaf + 30, 1000, z2 - 60], "stone"),
    block([leaf, 1500, (z1 + z2) / 2 - 90, leaf + 6, 1640, (z1 + z2) / 2 + 90], "stone"),
  ];
  const ink = (za: number, ya: number, zb: number, yb: number) =>
    pieces.push(block([leaf + 6, 1500 + ya, (z1 + z2) / 2 - zb, leaf + 10, 1500 + yb, (z1 + z2) / 2 - za], "ink"));
  ink(-50, 30, -38, 110);
  ink(0, 100, 50, 110);
  ink(38, 70, 50, 110);
  ink(0, 66, 50, 76);
  ink(0, 30, 12, 76);
  ink(0, 30, 50, 40);
  return pieces;
}

/** A walnut heating grille under the window seat. */
function grille(): Piece[] {
  const slats: Piece[] = [block([2244, 110, -1700, 2250, 390, -600], "ink")];
  for (let z = -1690; z < -600; z += 44) slats.push(block([2236, 110, z, 2250, 390, z + 22], "walnut", "y"));
  return slats;
}

const LEAVES = [WINDOW.z1, WINDOW.z1 + 600] as const;
/** The glass, set in the wall's opening, its frame flush with the plaster and a reveal outside it. */
const GLASS = 2715;

/**
 * One leaf's art glass: a border, a stem and a square at the head, with two of Wright's red squares. The cames are
 * grey metal with no silhouette: seen edge-on from the opening, a hull round every came closed the panes into a black
 * lattice, so the snow behind them could not read.
 */
function leaf(z0: number): Piece[] {
  const pieces: Piece[] = [];
  const came = (z1: number, y1: number, z2: number, y2: number) => pieces.push(block([GLASS - 5, y1 - 2, z1 - 2, GLASS + 5, y2 + 2, z2 + 2], "stone"));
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
  const { z1, z2, y2 } = WINDOW;
  return [
    block([GLASS - 20, y2, z1 - 40, GLASS + 20, BAND.low, z2 + 40], "walnut", "z"),
    block([GLASS - 20, 880, z1 - 40, GLASS + 20, y2, z1], "walnut", "y"),
    block([GLASS - 20, 880, z2, GLASS + 20, y2, z2 + 40], "walnut", "y"),
    block([GLASS - 20, 880, z1, GLASS + 20, 900, z2], "walnut", "z"),
    block([2660, 860, z1 - 110, GLASS - 20, 880, z2 + 110], "walnut", "z"),
    block([2680, 880 - 120, z1 - 110, 2700, 860, z2 + 110], "walnut", "z"),
    block([2680, 860, z1 - 110, 2700, BAND.low, z1 - 40], "walnut", "y"),
    block([2680, 860, z2 + 40, 2700, BAND.low, z2 + 110], "walnut", "y"),
    ...LEAVES.flatMap(leaf),
    block([2290, 0, -1810, 2700, 80, -490], "ink"),
    block([2250, 80, -1850, 2700, 420, -450], "walnut", "z"),
    mapped(cushion([2270, 420, -1830, 2690, 500, -470], "linen", 20), { size: [420, 420] }),
    ...grille(),
  ];
}

/**
 * The window's snow. At ten, snow is falling and a thin line of it lies along the outer sill. By morning the frost has
 * crusted over the meeting stiles and spread across both leaves (a drawn map of crystals), and a smooth drift is
 * banked against the foot of the panes outside, with no mark in it.
 */
function snow(altered: boolean): Piece[] {
  const { after } = change("window");
  const [z1, z2] = [after!.min.z, after!.max.z];
  const sill = 900;
  if (!altered) return [block([GLASS + 20, sill - 20, z1, GLASS + 45, sill - 2, z2], "snow")];
  const drift: [number, number][] = [[z1, sill]];
  for (let i = 0; i <= 24; i++) {
    const z = z1 + ((z2 - z1) * i) / 24;
    const t = i / 24;
    drift.push([z, sill + 230 + 130 * (2 * t - 1) ** 2 + 40 * t + 16 * Math.sin(t * Math.PI * 3.4)]);
  }
  drift.push([z2, sill]);
  const join = (z1 + z2) / 2;
  const frost = pane(
    [
      [join - 300, 920],
      [join + 300, 920],
      [join + 300, 1900],
      [join - 300, 1900],
    ],
    GLASS - 12,
    "frost",
  );
  return [
    { ...frost, map: { size: [600, 980], origin: [join - 300, 920] } },
    ...[GLASS + 14, GLASS + 24, GLASS + 34, GLASS + 44].map((x) => pane(drift, x, "drift")),
    block([GLASS + 14, sill - 20, z1, GLASS + 45, sill + 60, z2], "drift"),
  ];
}

/** At ten the fire is burning on the grate; in the morning it is a deep bed of ash, two burnt ends and a still ribbon of smoke. */
function fire(altered: boolean): Piece[] {
  if (!altered) {
    return [
      cylinder({ x: 0, y: 345, z: -2240, radius: 55, length: 720, along: "x" }, "walnut"),
      cylinder({ x: 0, y: 345, z: -2160, radius: 50, length: 660, along: "x" }, "walnut"),
      cylinder({ x: 30, y: 430, z: -2200, radius: 46, length: 600, along: "x" }, "walnut"),
      ...[
        [-270, 330, 130, 230, -50],
        [-160, 335, 170, 330, 25],
        [-40, 340, 200, 390, -30],
        [80, 340, 180, 350, 35],
        [200, 335, 160, 290, -20],
        [290, 330, 110, 200, 40],
      ].map(([x, y, width, height, lean]) => [x, y, width * 0.85, height * 0.5, lean * 0.6]).flatMap(([x, y, width, height, lean]) => [
        tongue({ x, y, z: -2124, width, height, lean }, "flame"),
        tongue({ x: x + lean * 0.15, y: y + 6, z: -2120, width: width * 0.72, height: height * 0.72, lean: lean * 0.7 }, "fire"),
        tongue({ x: x + lean * 0.1, y: y + 10, z: -2116, width: width * 0.4, height: height * 0.42, lean: lean * 0.4 }, "glow"),
      ]),
    ];
  }
  return [
    ...[
      [0, -2250, 840, 70, 240, 0],
      [-210, -2190, 400, 100, 200, 0.4],
      [170, -2230, 360, 90, 190, 1.1],
      [-10, -2150, 320, 60, 130, 0.8],
      [300, -2160, 220, 50, 120, 0.2],
      [-330, -2240, 220, 55, 140, 1.4],
    ].map(([x, z, width, height, depth, turn]) => mound({ x, y: 300, z, width, height, depth, turn }, "ash")),
    block([-205, 436, -2215, -185, 446, -2195], "flame"),
    block([95, 402, -2235, 111, 410, -2219], "flame"),
    cylinder({ x: -300, y: 350, z: -2170, radius: 40, length: 170, along: "x" }, "ink"),
    cylinder({ x: 310, y: 345, z: -2230, radius: 36, length: 150, along: "x" }, "ink"),
    ...[
      [-80, 435, -2190, 50],
      [40, 380, -2160, 36],
      [150, 402, -2240, 44],
      [-230, 402, -2240, 30],
      [240, 368, -2190, 28],
      [-20, 390, -2280, 34],
    ].map(([x, y, z, size]) => block([x - size / 2, y - size / 3, z - size / 2, x + size / 2, y + size / 3, z + size / 2], "ink")),
    thread(
      [
        [-40, 400, -2200],
        [-5, 480, -2215],
        [-55, 570, -2240],
        [15, 660, -2275],
        [-25, 760, -2320],
      ],
      { from: 16, to: 3 },
      "stone",
    ),
  ];
}

/** An ivory candle on a walnut stick: burnt down by a third between ten and morning, with a little wax run. */
function candle(altered: boolean): Piece[] {
  const { before, after } = change("candle");
  const [x, z] = middle(before!);
  const top = (altered ? after! : before!).max.y;
  return [
    cylinder({ x, y: SHELF.high, z, radius: 45, length: 35 }, "walnut"),
    cylinder({ x, y: SHELF.high + 35, z, radius: 22, length: top - SHELF.high - 35 - 12 }, "ivory"),
    ...(altered ? [cylinder({ x, y: SHELF.high + 35, z, radius: 28, length: 6 }, "ivory")] : []),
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
    mapped(cushion([-250, 400, -250, 250, 460, 250], "wool", 30), { size: [420, 420] }),
    ...[45, 135, 225, 315].map((degrees) => {
      const t = (degrees * Math.PI) / 180;
      return block([255 * Math.sin(t) - 20, 0, 255 * Math.cos(t) - 20, 255 * Math.sin(t) + 20, 300, 255 * Math.cos(t) + 20], "walnut", "y");
    }),
  ];
  for (let i = 0; i <= 12; i++) {
    const t = ((100 + (160 * i) / 12) * Math.PI) / 180;
    pieces.push(block([290 * Math.sin(t) - 11, 400, 290 * Math.cos(t) - 11, 290 * Math.sin(t) + 11, 720, 290 * Math.cos(t) + 11], "walnut", "y"));
  }
  return place(pieces, { at: [x, 0, z], yaw: altered ? -42 : -60 });
}

const RUG: Span = [-1100, 0, -1400, 1500, 12, 500];

type Flat = (readonly [number, number])[];

/** The part of an outline in the x-z plane where `keep` is at least 0 (one edge of Sutherland-Hodgman). */
function clip(outline: Flat, keep: (x: number, z: number) => number): Flat {
  const kept: Flat = [];
  outline.forEach(([x, z], i) => {
    const [nx, nz] = outline[(i + 1) % outline.length];
    const [a, b] = [keep(x, z), keep(nx, nz)];
    if (a >= 0) kept.push([x, z]);
    if ((a >= 0) !== (b >= 0)) {
      const t = a / (a - b);
      kept.push([x + (nx - x) * t, z + (nz - z) * t]);
    }
  });
  return kept;
}

const rect = (x1: number, z1: number, x2: number, z2: number): Flat => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];

/** The rug's size, for its drawn pattern: millimetres across and deep. */
export const RUG_SIZE = [RUG[3] - RUG[0], RUG[5] - RUG[2]] as const;

/**
 * The rug, its pattern drawn on its map (`rugPattern` in `maps.ts`). Altered, its front corner is turned over onto
 * itself, its border lying back on the field: the corner is cut at the fold and the floor shows.
 */
function rug(altered: boolean): Piece[] {
  const [x1, , z1, x2, y2, z2] = RUG;
  const { before } = change("rug");
  const leg = before!.max.x - before!.min.x;
  const keep = altered ? (x: number, z: number) => x - x1 + (z2 - z) - leg : () => 1;
  const pieces: Piece[] = [mapped(slab(clip(rect(x1, z1, x2, z2), keep), 0, y2, "rug"), { size: RUG_SIZE, origin: [x1, -z2] })];
  if (altered) pieces.push(mapped(slab([[x1 + leg, z2], [x1, z2 - leg], [x1 + leg, z2 - leg]], y2 + 1, 10, "rug"), { size: RUG_SIZE, origin: [x1, -z2] }));
  return pieces;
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
  return [
    ...hearth(),
    ...casework(),
    ...books(),
    ...cards(),
    ...radio(),
    ...lamp(),
    ...stationery(),
    ...mirror(),
    ...bed(),
    ...nightTable(),
    ...table(),
    ...luggage(),
    ...door(),
    ...window(),
  ];
}

/**
 * Each change's pieces in one room, by the change's key. The rug is drawn whole by its change, since the turned corner
 * cuts its field; it takes no silhouette.
 */
export function changedPieces(altered: boolean) {
  return {
    window: snow(altered),
    fire: fire(altered),
    candle: candle(altered),
    chair: chair(altered),
    coverlet: coverlet(altered),
    rug: rug(altered),
    print: print(altered),
  } satisfies Record<(typeof scene.changes)[number]["key"], Piece[]>;
}

/** Planes that catch the key light's shadow on the floor, the walls and the furniture's lit tops and faces. */
export const CATCHERS: Span[] = [
  [-2700, 1, -2400, 2700, 1, 3600],
  [-2700, 0, -2398, 2700, CEILING, -2398],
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
  [-700, 361, -1080, 500, 361, -620],
];
