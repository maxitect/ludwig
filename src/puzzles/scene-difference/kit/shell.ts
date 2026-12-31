import { arcBand, block, cone, cylinder, facing, mapped, type Piece, place, type Span, tongue } from "./build";

/**
 * The kit's architecture: what is built into a room's walls and ceiling. Every piece of the kit is drawn about its own
 * origin in scene millimetres and stood in a room with `place`. A piece that goes against a wall has its back at z = 0,
 * is centred on x = 0 and faces +z into the room.
 */

export const CEILING = 2700;
/** The walnut datum band every opening and tall case stops at. */
export const BAND = { low: 1980, high: 2060 } as const;
/** The wall shelf and the mantel, one line round the room. */
export const SHELF = { low: 1260, high: 1310 } as const;

const FIRE = { x: 550, low: 240, high: 768, back: 40 } as const;
/** The firebox's lining: brick blackened by fires. */
const LINING = 40;
const BREAST_FRONT = 400;

/** Where a hearth's light comes from, about its own origin. */
export const HEARTH_GLOW = [0, 420, 210] as const;

/**
 * The chimney breast, `breast` wide and up to the ceiling, with its firebox, lintel, raised hearth, andirons, grate and
 * log basket. The hearth runs on `ledge` past the breast at both ends. The breast is Roman brick laid in long courses
 * (the brick map stretched along the wall, its first course at `origin`), or plaster with a brick surround to the fire.
 */
export function hearth({ breast = 2400, ledge = 300, face = "brick", origin = [0, 0], basket = true }: {
  breast?: number;
  ledge?: number;
  face?: "brick" | "plaster";
  origin?: readonly [number, number];
  basket?: boolean;
} = {}): Piece[] {
  const x = breast / 2;
  const end = x + ledge;
  const front = BREAST_FRONT;
  const brick = (span: Span) => mapped(block(span, "brick"), { size: [1150, 560], origin });
  const soot = (span: Span) => mapped(block(span, "soot"), { size: [1150, 560] });
  const upper = (span: Span) => (face === "brick" ? brick(span) : block(span, "plaster"));
  const cheek = 800;
  const surround: Piece[] =
    face === "brick"
      ? [
          brick([-x, FIRE.low, 0, -FIRE.x, FIRE.high, front]),
          brick([FIRE.x, FIRE.low, 0, x, FIRE.high, front]),
          brick([-x, FIRE.high, 0, x, CEILING, front]),
        ]
      : [
          upper([-x, FIRE.low, 0, -cheek, SHELF.low, front]),
          upper([cheek, FIRE.low, 0, x, SHELF.low, front]),
          upper([-x, SHELF.low, 0, x, CEILING, front]),
          brick([-cheek, FIRE.low, 0, -FIRE.x, FIRE.high, front]),
          brick([FIRE.x, FIRE.low, 0, cheek, FIRE.high, front]),
          brick([-cheek, FIRE.high, 0, cheek, SHELF.low, front]),
        ];
  return [
    ...surround,
    block([-650, FIRE.high, front, 650, FIRE.high + 80, front + 18], "stone"),
    block([-FIRE.x, FIRE.high - 12, front + 2, FIRE.x, FIRE.high, front + 18], "ink"),
    soot([-FIRE.x, FIRE.low, FIRE.back - LINING, FIRE.x, FIRE.high, FIRE.back]),
    soot([-FIRE.x, FIRE.low, FIRE.back, -FIRE.x + LINING, FIRE.high, front]),
    soot([FIRE.x - LINING, FIRE.low, FIRE.back, FIRE.x, FIRE.high, front]),
    soot([-FIRE.x, FIRE.high - LINING, FIRE.back, FIRE.x, FIRE.high, front]),
    soot([-FIRE.x + LINING, FIRE.low, FIRE.back, FIRE.x - LINING, FIRE.low + 10, front]),
    block([-end - 20, 200, front, end + 20, 240, front + 520], "stone"),
    brick([-end, 0, front, end, 200, front + 500]),
    brick([-end, 0, 0, -x, 200, front]),
    brick([x, 0, 0, end, 200, front]),
    block([-end, 200, 0, -x, 240, front], "stone"),
    block([x, 200, 0, end, 240, front], "stone"),
    ...andirons(),
    ...grate(),
    ...(basket ? place(logBasket(), { at: [x + ledge / 2, 240, 220], yaw: 12 }) : []),
  ];
}

/** Two andirons: an upright with a turned finial at the front, a bar running back under the grate. */
function andirons(): Piece[] {
  return [-330, 330].flatMap((at) => [
    block([at - 22, 250, 288, at + 22, 470, 332], "ink"),
    block([at - 13, 250, 70, at + 13, 290, 330], "ink"),
    cylinder({ x: at, y: 470, z: 310, radius: 34, length: 24 }, "ink"),
    cone({ x: at, y: 494, z: 310, radius: 26, height: 46, segments: 12 }, "ink"),
    block([at - 30, 250, 282, at + 30, 262, 338], "ink"),
  ]);
}

/** The grate the fire sits in, between the andirons: a basket of bars. */
function grate(): Piece[] {
  const bars: Piece[] = [];
  for (let z = 100; z <= 260; z += 40) bars.push(block([-300, 296, z - 7, 300, 310, z + 7], "ink"));
  for (const x of [-300, -150, 0, 150, 300]) bars.push(block([x - 7, 296, 252, x + 7, 380, 266], "ink"));
  bars.push(block([-300, 370, 250, 300, 382, 268], "ink"));
  return bars;
}

/** A fire burning on the grate, about the hearth's origin: three logs and six flames, each a tongue in three tones. */
export function fire(): Piece[] {
  return [
    cylinder({ x: 0, y: 345, z: 160, radius: 55, length: 720, along: "x" }, "walnut"),
    cylinder({ x: 0, y: 345, z: 240, radius: 50, length: 660, along: "x" }, "walnut"),
    cylinder({ x: 30, y: 430, z: 200, radius: 46, length: 600, along: "x" }, "walnut"),
    ...[
      [-270, 330, 130, 230, -50],
      [-160, 335, 170, 330, 25],
      [-40, 340, 200, 390, -30],
      [80, 340, 180, 350, 35],
      [200, 335, 160, 290, -20],
      [290, 330, 110, 200, 40],
    ].map(([x, y, width, height, lean]) => [x, y, width * 0.85, height * 0.5, lean * 0.6]).flatMap(([x, y, width, height, lean]) => [
      tongue({ x, y, z: 276, width, height, lean }, "flame"),
      tongue({ x: x + lean * 0.15, y: y + 6, z: 280, width: width * 0.72, height: height * 0.72, lean: lean * 0.7 }, "fire"),
      tongue({ x: x + lean * 0.1, y: y + 10, z: 284, width: width * 0.4, height: height * 0.42, lean: lean * 0.4 }, "glow"),
    ]),
  ];
}

/** A log basket; `logs` is how many of its three are left. */
export function logBasket(logs = 3): Piece[] {
  return [
    arcBand({ inner: 120, outer: 135, from: 0, to: 360, y: 0, height: 220 }, "walnut"),
    cylinder({ x: 0, y: 0, z: 0, radius: 128, length: 14 }, "walnut"),
    ...[
      cylinder({ x: -40, y: 250, z: 0, radius: 42, length: 320, along: "z" }, "walnut"),
      cylinder({ x: 50, y: 248, z: 10, radius: 38, length: 300, along: "z" }, "walnut"),
      cylinder({ x: 5, y: 300, z: -5, radius: 36, length: 290, along: "z" }, "walnut"),
    ].slice(0, logs),
  ];
}

/** Wright's ceiling light: a square walnut grille over a lit panel, flush to the ceiling. */
export function ceilingLight(): Piece[] {
  const half = 220;
  return [
    block([-half, CEILING - 50, -half, half, CEILING, -half + 30], "walnut"),
    block([-half, CEILING - 50, half - 30, half, CEILING, half], "walnut"),
    block([-half, CEILING - 50, -half + 30, -half + 30, CEILING, half - 30], "walnut", "z"),
    block([half - 30, CEILING - 50, -half + 30, half, CEILING, half - 30], "walnut", "z"),
    block([-6, CEILING - 50, -half + 30, 6, CEILING, half - 30], "walnut", "z"),
    block([-half + 30, CEILING - 50, -6, half - 30, CEILING, 6], "walnut"),
    block([-half + 30, CEILING - 40, -half + 30, half - 30, CEILING - 30, half - 30], "glow"),
  ];
}

/** The window's glass, set back in the wall's opening: its frame stands flush with the plaster and a reveal outside it. */
export const GLASS = -15;
/** A wall's thickness, which gives an opening its reveal. */
export const WALL = 260;
const LEAF = 600;
const SILL = 900;
const HEAD = 1960;

/** The hole in the wall a window of `leaves` casements is set in: x1, y1, x2, y2 on the wall. */
export const windowHole = (leaves: number) => [(-leaves * LEAF) / 2 - 40, 880, (leaves * LEAF) / 2 + 40, BAND.low] as const;

/**
 * One casement's art glass: a border, a stem and a square at the head, with two of Wright's red squares. The cames are
 * grey metal with no silhouette: seen edge-on from the opening, a hull round every came closed the panes into a black
 * lattice, so the snow behind them could not read.
 */
function casement(x0: number): Piece[] {
  const pieces: Piece[] = [];
  const came = (x1: number, y1: number, x2: number, y2: number) =>
    pieces.push(block([x1 - 2, y1 - 2, GLASS - 5, x2 + 2, y2 + 2, GLASS + 5], "stone"));
  const [xi, xo, yb, yt] = [x0 + 40, x0 + 560, 940, 1920];
  const m = (xi + xo) / 2;
  came(xi + 50, yb + 50, xi + 58, yt - 50);
  came(xo - 58, yb + 50, xo - 50, yt - 50);
  came(xi + 50, yb + 50, xo - 50, yb + 58);
  came(xi + 50, yt - 58, xo - 50, yt - 50);
  came(m - 34, yb + 58, m - 26, yt - 300);
  came(m + 26, yb + 58, m + 34, yt - 300);
  for (const y of [yb + 300, yb + 600]) {
    came(xi + 58, y, m - 34, y + 8);
    came(m + 34, y, xo - 58, y + 8);
  }
  came(m - 90, yt - 300, m + 90, yt - 292);
  came(m - 90, yt - 130, m + 90, yt - 122);
  came(m - 90, yt - 292, m - 82, yt - 130);
  came(m + 82, yt - 292, m + 90, yt - 130);
  for (const y of [yt - 233, yb + 282]) pieces.push(block([m - 22, y, GLASS - 3, m + 22, y + 44, GLASS + 3], "red"));
  pieces.push(
    block([x0, SILL, GLASS - 15, x0 + 40, HEAD, GLASS + 15], "walnut", "y"),
    block([x0 + 560, SILL, GLASS - 15, x0 + 600, HEAD, GLASS + 15], "walnut", "y"),
    block([x0 + 40, SILL, GLASS - 15, x0 + 560, 940, GLASS + 15], "walnut"),
    block([x0 + 40, 1920, GLASS - 15, x0 + 560, HEAD, GLASS + 15], "walnut"),
  );
  return pieces;
}

/** A window of `leaves` leaded casements in a walnut frame, its head under the band and its sill standing out of the wall. */
export function leadedWindow(leaves = 2): Piece[] {
  const half = (leaves * LEAF) / 2;
  return [
    block([-half - 40, HEAD, GLASS - 20, half + 40, BAND.low, GLASS + 20], "walnut"),
    block([-half - 40, 880, GLASS - 20, -half, HEAD, GLASS + 20], "walnut", "y"),
    block([half, 880, GLASS - 20, half + 40, HEAD, GLASS + 20], "walnut", "y"),
    block([-half, 880, GLASS - 20, half, SILL, GLASS + 20], "walnut"),
    block([-half - 110, 860, GLASS + 20, half + 110, 880, 40], "walnut"),
    block([-half - 110, 760, 0, half + 110, 860, 20], "walnut"),
    block([-half - 110, 860, 0, -half - 40, BAND.low, 20], "walnut", "y"),
    block([half + 40, 860, 0, half + 110, BAND.low, 20], "walnut", "y"),
    ...Array.from({ length: leaves }, (_, i) => casement(-half + i * LEAF)).flat(),
  ];
}

/** The outside of a window's opening: the stone sill, and the jambs and head lined in the moonlit blue. */
export function reveal(leaves = 2): Piece[] {
  const [x1, sill, x2, head] = windowHole(leaves);
  return [
    block([x1 - 30, 860, -WALL - 60, x2 + 30, 880, GLASS - 15], "stone"),
    block([x1, sill, -WALL, x1 + 4, head, GLASS - 20], "fell"),
    block([x2 - 4, sill, -WALL, x2, head, GLASS - 20], "fell"),
    block([x1, head - 4, -WALL, x2, head, GLASS - 20], "fell"),
  ];
}

/** The balcony outside a window: its deck under deep snow, and its rail along the edge, from x1 to x2. */
const BALCONY = { edge: -1260, deck: 860, rail: 1300, x1: -3450, x2: 1750 } as const;
/** The near fell and the far one, each a snowfield standing `z` off with its ridge, a height at each x. */
const FELLS = {
  near: { z: -5300, ridge: (x: number) => 1350 + 380 * Math.sin(x / 2300) + 190 * Math.sin(x / 870 + 1) },
  far: { z: -9800, ridge: (x: number) => 2900 + 520 * Math.sin(x / 4100 + 2) + 210 * Math.sin(x / 1300) },
} as const;
/** The ridges and the firs are laid out from this far left of the window, so its middle looks onto the near fell's dip. */
const LANDSCAPE = 1150;
/** Firs along each ridge, by x and height, so some stand in every view through the window. */
const FIRS = {
  near: [[-10500, 1700], [-9200, 1500], [-5700, 1900], [-4000, 1300], [-2500, 1700], [-400, 1500], [1900, 1600]],
  far: [[-19000, 1400], [-16300, 1200], [-12100, 1400], [-9500, 1300], [-7000, 1100], [-3600, 1400], [-1100, 1300], [2600, 1200], [3500, 1000]],
} as const;

/** The balcony under its snow: the deck buried to the sill, balusters standing out of it, and a ridge of snow on the rail. */
function balcony(): Piece[] {
  const { edge, deck, rail, x1, x2 } = BALCONY;
  const balusters: Piece[] = [];
  for (let x = x1 + 250; x < x2 - 100; x += 450) balusters.push(block([x, deck - 100, edge - 28, x + 16, rail - 60, edge - 12], "ink"));
  return [
    block([x1, 620, edge - 40, x2, deck, -WALL], "snow"),
    block([x1, deck - 100, edge - 40, x1 + 40, rail, edge], "ink"),
    block([x2 - 40, deck - 100, edge - 40, x2, rail, edge], "ink"),
    block([x1, rail - 60, edge - 40, x2, rail, edge], "ink"),
    block([x1 - 20, rail, edge - 60, x2 + 20, rail + 70, edge + 20], "snow"),
    ...balusters,
  ];
}

/** A fir in three tiers, snow lying on each: `base` is where it stands, half buried, behind the ridge's line. */
function fir(x: number, z: number, base: number, height: number): Piece[] {
  return [0, 1, 2].flatMap((tier) => {
    const y = base + height * (0.12 + tier * 0.28);
    const [radius, tall] = [height * (0.22 - tier * 0.06), height * (0.46 - tier * 0.08)];
    return [
      ...place([cone({ x: 0, y, z: 0, radius, height: tall, segments: 5 }, "ink")], { at: [x, 0, z], yaw: 90 }),
      ...place([cone({ x: 0, y: y + tall * 0.6, z: 0, radius: radius * 0.44, height: tall * 0.4, segments: 5 }, "snow")], { at: [x, 0, z + 40], yaw: 90 }),
    ];
  });
}

/**
 * The moonlit night outside a window: the balcony, the near fell in snow and the far one bluer, each with firs along its
 * ridge, and a moon in a dark sky. Unlit, and the same in both versions of a room.
 */
export function night(): Piece[] {
  const fell = ({ z, ridge }: (typeof FELLS)[keyof typeof FELLS], finish: Piece["finish"]) => {
    const line: [number, number][] = [];
    for (let x = -40000; x <= 30000; x += 500) line.push([x + LANDSCAPE, ridge(x)]);
    return facing([[-40000 + LANDSCAPE, -3000], ...line, [30000 + LANDSCAPE, -3000]], z, finish);
  };
  const firs = (key: keyof typeof FELLS, sunk: number) =>
    FIRS[key].flatMap(([x, height]) => fir(x + LANDSCAPE, FELLS[key].z + 300, FELLS[key].ridge(x) - sunk, height));
  return [
    ...balcony(),
    fell(FELLS.near, "snow"),
    fell(FELLS.far, "fell"),
    ...firs("near", 200),
    ...firs("far", 150),
    // Inside the camera's 30 m far plane along the most oblique sightline through the window, or the sky is clipped.
    block([-38850, -6000, -11120, 31150, 16000, -11100], "sky"),
    ...place([cylinder({ x: 0, y: 0, z: 0, radius: 420, length: 20, along: "z", segments: 20 }, "glow")], { at: [-1850, 5200, -11000] }),
  ];
}

const DOOR = { width: 900, top: BAND.low - 70 } as const;
/** The hole in the wall a door is hung in: x1, y1, x2, y2 on the wall. */
export const doorHole = [-DOOR.width / 2, 0, DOOR.width / 2, DOOR.top] as const;

/** Each figure as strokes on a 50 by 80 grid: x1, y1, x2, y2 up from its foot. */
const FIGURES: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  "1": [[0, 0, 12, 80]],
  "2": [[0, 70, 50, 80], [38, 40, 50, 80], [0, 36, 50, 46], [0, 0, 12, 46], [0, 0, 50, 10]],
  "7": [[0, 70, 50, 80], [38, 0, 50, 80]],
};
/** Where each figure of a two-figure number starts, about the plate's middle, as the porter's brass plate has them. */
const TENS = -50;

/** A door hung back in its reveal under the band, with its handle and, if it has one, its number on a plate. */
export function door(number = ""): Piece[] {
  const { width, top } = DOOR;
  const half = width / 2;
  const leaf = -70;
  const plate: Piece[] = number
    ? [
        block([-90, 1500, leaf, 90, 1640, leaf + 6], "stone"),
        ...[...number].flatMap((figure, i) =>
          FIGURES[figure].map(([x1, y1, x2, y2]) => {
            const x = number.length === 1 ? -25 : TENS + i * 50;
            return block([x + x1, 1530 + y1, leaf + 6, x + x2, 1530 + y2, leaf + 10], "ink");
          }),
        ),
      ]
    : [];
  return [
    block([-half, 0, leaf - 40, half, top, leaf], "walnut", "y"),
    block([-half - 70, 0, 0, -half, top + 70, 20], "walnut", "y"),
    block([half, 0, 0, half + 70, top + 70, 20], "walnut", "y"),
    block([-half - 70, top, 0, half + 70, top + 70, 20], "walnut"),
    block([-half + 60, 980, leaf, -half + 120, 1000, leaf + 30], "stone"),
    ...plate,
  ];
}
