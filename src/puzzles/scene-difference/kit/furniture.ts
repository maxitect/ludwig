import { arcBand, ball, block, cushion, cylinder, facing, type Finish, mapped, type Mapping, type Piece, place, slab, type Span, turned } from "./build";

/**
 * The kit's furniture, each a function of a few parameters that returns its pieces about its own origin: on the floor at
 * y = 0, centred on x = 0, its front to +z. What goes against a wall has its back at z = 0; what stands free is centred
 * on z = 0 too.
 */

const WEAVE: Mapping = { size: [420, 420] };
const wool = (piece: Piece) => mapped(piece, WEAVE);
const softLinen = (span: Span, radius: number) => mapped(cushion(span, "linen", radius), WEAVE);

/** A low walnut cabinet of `doors` doors on a recessed plinth, `width` wide. */
export function cabinet({ width, doors = 2 }: { width: number; doors?: number }): Piece[] {
  const x = width / 2;
  const door = width / doors;
  return [
    block([-x, 0, 0, x, 80, 340], "ink"),
    block([-x, 80, 0, x, 720, 400], "walnut"),
    block([-x, 720, 0, x, 750, 420], "walnut"),
    ...Array.from({ length: doors }, (_, i) =>
      block([-x + i * door + 4, 90, 400, -x + (i + 1) * door - 4, 710, 416], "walnut", "y"),
    ),
    ...Array.from({ length: doors }, (_, i) => {
      const pull = i === 0 ? -x + door - 60 : -x + i * door + 40;
      return block([pull, 560, 416, pull + 20, 700, 428], "walnut", "y");
    }),
  ];
}

/** The square-shaded lamp after Wright's Taliesin lamp. */
export const squareLamp = (): Piece[] => [
  block([-100, 0, -100, 100, 20, 100], "walnut"),
  block([-18, 20, -18, 18, 380, 18], "walnut", "y"),
  block([-150, 130, -150, 150, 145, 150], "walnut"),
  cushion([-140, 235, -140, 140, 380, 140], "glow", 6),
  block([-180, 380, -180, 180, 398, 180], "walnut"),
];
export const SQUARE_LAMP_GLOW = [0, 310, 0] as const;

/** A small lamp for a night table or a desk. */
export const smallLamp = (): Piece[] => [
  block([-60, 0, -60, 60, 15, 60], "walnut"),
  block([-10, 15, -10, 10, 220, 10], "walnut", "y"),
  cushion([-100, 200, -100, 100, 340, 100], "glow", 6),
  block([-120, 340, -120, 120, 355, 120], "walnut"),
];
export const SMALL_LAMP_GLOW = [0, 270, 0] as const;

/** A lamp's light on the wall behind it, from its foot's height: two flared patches, below its shade and above it. */
const wash = (...outlines: (readonly (readonly [number, number])[])[]) => outlines.map((outline) => facing(outline, 4, "wash"));
export const squareLampWash = () =>
  wash([[-150, 235], [150, 235], [330, 20], [-330, 20]], [[-170, 398], [170, 398], [260, 508], [-260, 508]]);
export const smallLampWash = () =>
  wash([[-120, 355], [120, 355], [250, 720], [-250, 720]], [[-100, 200], [100, 200], [200, 15], [-200, 15]]);

/** A walnut headboard panel, part of the wall, capped with a shelf. */
export const headboard = (width: number): Piece[] => [
  block([-width / 2, 0, 0, width / 2, 1100, 20], "walnut"),
  block([-width / 2 - 50, 1100, 0, width / 2 + 50, 1130, 150], "walnut"),
];

/** A bed `width` wide with its head at z = 0: a walnut frame, the mattress, a pillow or two, and a throw across the foot. */
export function bed({ width, pillows = 2 }: { width: number; pillows?: 1 | 2 }): Piece[] {
  const x = width / 2;
  const pillow = pillows === 2 ? 620 : 700;
  const lefts = pillows === 2 ? [-x + 60, x - 70 - pillow] : [-pillow / 2];
  return [
    block([-x + 60, 0, 80, x - 60, 80, 1960], "ink"),
    block([-x, 80, 20, x, 300, 2020], "walnut", "z"),
    mapped(block([-x + 10, 300, 30, x - 10, 470, 2010], "linen"), WEAVE),
    ...lefts.map((left) => softLinen([left, 470, 60, left + pillow, 590, 370], 40)),
    block([-x - 12, 286, 1690, x + 12, 494, 1702], "ink"),
    block([-x - 12, 286, 1720, x + 12, 494, 1732], "ink"),
    wool(block([-x - 20, 494, 1800, x + 20, 530, 2000], "wool")),
    wool(block([-x - 20, 300, 2000, x + 20, 530, 2016], "wool")),
  ];
}

/**
 * The coverlet, from the pillows to the foot, hanging to the frame at the sides. With `turned` set, the head corner at
 * +x (or -x when it is negative) is turned back along a leg of that length.
 */
export function coverlet({ width, turned = 0 }: { width: number; turned?: number }): Piece[] {
  const [far, near, head, foot] = [-width / 2 - 10, width / 2 + 10, 400, 2020];
  if (!turned) return [wool(slab([[near, head], [near, foot], [far, foot], [far, head]], 290, 200, "wool"))];
  const side = Math.sign(turned);
  const leg = Math.abs(turned);
  const x = side > 0 ? near : far;
  const other = side > 0 ? far : near;
  return [
    wool(slab([[x, head + leg], [x, foot], [other, foot], [other, head], [x - side * leg, head]], 290, 200, "wool")),
    wool(slab([[x, head + leg], [x - side * leg, head], [x - side * leg, head + leg]], 490, 14, "wool")),
  ];
}

/** A night table with one drawer front, its top at 500. */
export const nightTable = ({ width = 430 }: { width?: number } = {}): Piece[] => {
  const x = width / 2;
  return [
    block([-x + 40, 0, 40, x - 40, 80, 360], "ink"),
    block([-x, 80, 0, x, 500, 400], "walnut"),
    block([-x + 20, 320, 400, x - 20, 480, 412], "walnut"),
  ];
};

/** A low table on two slab legs joined by a stretcher, its top at 360. */
export function lowTable({ width = 1200, depth = 460 }: { width?: number; depth?: number } = {}): Piece[] {
  const [x, z] = [width / 2, depth / 2];
  return [
    block([-x, 330, -z, x, 360, z], "walnut"),
    block([-x + 100, 0, -z + 80, -x + 180, 330, z - 80], "walnut", "y"),
    block([x - 180, 0, -z + 80, x - 100, 330, z - 80], "walnut", "y"),
    block([-x + 180, 60, -z + 100, x - 180, 80, z - 100], "walnut"),
  ];
}

/** A suitcase on a walnut luggage rack. */
export function luggage(): Piece[] {
  const [x, z] = [290, 190];
  const pieces: Piece[] = [];
  for (const px of [-x + 20, x - 40]) for (const pz of [-z + 20, z - 40]) pieces.push(block([px, 0, pz, px + 20, 430, pz + 20], "walnut", "y"));
  for (const px of [-x + 20, x - 40]) pieces.push(block([px, 420, -z + 20, px + 20, 440, z - 20], "walnut", "z"));
  for (const pz of [-z + 60, -z + 140, z - 140, z - 60]) pieces.push(block([-x, 440, pz - 20, x, 448, pz + 20], "ink"));
  pieces.push(
    cushion([-x + 20, 448, -z + 30, x - 20, 648, z - 30], "wool", 20),
    block([-x + 80, 448, -z + 26, -x + 120, 652, z - 26], "ink"),
    block([x - 120, 448, -z + 26, x - 80, 652, z - 26], "ink"),
    block([-60, 600, z - 32, 60, 620, z - 26], "stone"),
    block([-x + 16, 586, -z + 26, x - 16, 594, z - 26], "ink"),
    block([-70, 520, z - 30, -56, 560, z - 6], "ink"),
    block([56, 520, z - 30, 70, 560, z - 6], "ink"),
    cylinder({ x: 0, y: 540, z: z - 12, radius: 10, length: 150, along: "x" }, "ink"),
    ...[-x + 20, x - 44].flatMap((px) => [
      block([px, 448, z - 34, px + 24, 476, z - 22], "stone"),
      block([px, 620, z - 34, px + 24, 648, z - 22], "stone"),
    ]),
  );
  return pieces;
}

/** A window seat `run` long: a walnut box with a slatted heating grille in its front and a linen cushion on it. */
export function windowSeat(run: number): Piece[] {
  const x = run / 2;
  const slats: Piece[] = [block([-x + 150, 110, 450, x - 150, 390, 456], "ink")];
  for (let at = -x + 160; at < x - 150; at += 44) slats.push(block([at, 110, 450, at + 22, 390, 464], "walnut", "y"));
  return [
    block([-x + 40, 0, 0, x - 40, 80, 410], "ink"),
    block([-x, 80, 0, x, 420, 450], "walnut"),
    softLinen([-x + 20, 420, 10, x - 20, 500, 430], 20),
    ...slats,
  ];
}

/** Wright's barrel chair: a slatted half-drum round a round seat, its back to -z. Room 12's has a square cushion on it. */
export function barrelChair({ round = false }: { round?: boolean } = {}): Piece[] {
  const pieces: Piece[] = [
    arcBand({ inner: 270, outer: 310, from: 0, to: 360, y: 300, height: 100 }, "walnut"),
    arcBand({ inner: 270, outer: 310, from: 95, to: 265, y: 720, height: 70 }, "walnut"),
    cylinder({ x: 0, y: 380, z: 0, radius: 275, length: 20 }, "walnut"),
    round
      ? wool(place([turned([[0, 0], [236, 0], [250, 14], [250, 42], [236, 56], [0, 60]], "wool")], { at: [0, 400, 0] })[0])
      : wool(cushion([-250, 400, -250, 250, 460, 250], "wool", 30)),
    ...[45, 135, 225, 315].map((degrees) => {
      const t = (degrees * Math.PI) / 180;
      return block([255 * Math.sin(t) - 20, 0, 255 * Math.cos(t) - 20, 255 * Math.sin(t) + 20, 300, 255 * Math.cos(t) + 20], "walnut", "y");
    }),
  ];
  for (let i = 0; i <= 12; i++) {
    const t = ((100 + (160 * i) / 12) * Math.PI) / 180;
    pieces.push(block([290 * Math.sin(t) - 11, 400, 290 * Math.cos(t) - 11, 290 * Math.sin(t) + 11, 720, 290 * Math.cos(t) + 11], "walnut", "y"));
  }
  return pieces;
}

/** The rug `rugPattern` is drawn for: millimetres across and deep. */
export const RUG_SIZE = [2600, 1900] as const;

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

/**
 * A rug, its pattern drawn on its map (`rugPattern` in `maps.ts`), centred on the floor. The map is laid in the room's
 * space, so the rug says where its middle stands, `at`. With `turned` set, its front corner at -x is turned over onto
 * itself along a leg of that length: the corner is cut at the fold, its border lies back on the field and the floor shows.
 * The part turned over shows its `back`, the plain weave; without one it keeps the pattern, as Room 12's does.
 */
export function rug({ size: [width, depth], at: [cx, cz], turned = 0, back }: { size: readonly [number, number]; at: readonly [number, number]; turned?: number; back?: "linen" }): Piece[] {
  const [x1, z1, x2, z2] = [-width / 2, -depth / 2, width / 2, depth / 2];
  const thick = 12;
  const map: Mapping = { size: [width, depth], origin: [cx + x1, -(cz + z2)] };
  const outline = clip([[x1, z1], [x2, z1], [x2, z2], [x1, z2]], (x, z) => (turned ? x - x1 + (z2 - z) - turned : 1));
  return [
    mapped(slab(outline, 0, thick, "rug"), map),
    ...(turned ? [mapped(slab([[x1 + turned, z2], [x1, z2 - turned], [x1 + turned, z2 - turned]], thick + 1, 10, back ?? "rug"), back ? WEAVE : map)] : []),
  ];
}

/** A mirror in a walnut frame, hung on a wall by its middle, with two strokes of light across the glass. */
export function mirror({ width, height }: { width: number; height: number }): Piece[] {
  const [x, y] = [width / 2, height / 2];
  return [
    block([-x, -y, 0, x, -y + 30, 24], "walnut"),
    block([-x, y - 30, 0, x, y, 24], "walnut"),
    block([-x, -y + 30, 0, -x + 30, y - 30, 24], "walnut", "y"),
    block([x - 30, -y + 30, 0, x, y - 30, 24], "walnut", "y"),
    block([-x + 30, -y + 30, 0, x - 30, y - 30, 10], "stone"),
    ...place([block([-12, -160, 0, 12, 160, 3], "ivory"), block([28, -110, 0, 40, 110, 3], "ivory")], {
      at: [-60, 0, 10],
      roll: { pivot: [0, 0, 0], degrees: -40 },
    }),
  ];
}

/** A picture in a walnut frame and an ivory mat, hung on a wall by its middle: `ground` and what is drawn on it, in the mat's window. */
export function picture({ width, height, draw }: { width: number; height: number; draw: (window: { x1: number; y1: number; x2: number; y2: number }, z: number) => Piece[] }): Piece[] {
  const [x, y, frame, front] = [width / 2, height / 2, 26, 25];
  const window = { x1: -x + 70, y1: -y + 90, x2: x - 70, y2: y - 70 };
  return [
    block([-x, -y, 0, x, -y + frame, front], "walnut"),
    block([-x, y - frame, 0, x, y, front], "walnut"),
    block([-x, -y + frame, 0, -x + frame, y - frame, front], "walnut", "y"),
    block([x - frame, -y + frame, 0, x, y - frame, front], "walnut", "y"),
    block([-x + frame, -y + frame, 0, x - frame, y - frame, front - 12], "ivory"),
    facing([[window.x1, window.y1], [window.x2, window.y1], [window.x2, window.y2], [window.x1, window.y2]], front - 11, "stone"),
    ...draw(window, front - 10),
  ];
}

/** A hill in ink under a red sun: the print in Room 12. */
export const hill = ({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }, z: number): Piece[] => [
  facing([[x1, y1], [x1, y1 + 110], [x1 + 80, y1 + 170], [x1 + 140, y1 + 140], [x1 + 210, y1 + 210], [x2, y1 + 90], [x2, y1]], z, "ink"),
  cylinder({ x: (x1 + x2) / 2 + 40, y: y2 - 100, z, radius: 36, length: 1, along: "z" }, "red"),
];

type Upholstery = "wool" | "leather";
const padded = (span: Span, cover: Upholstery, radius = 30, steps?: number) =>
  cover === "wool" ? wool(cushion(span, "wool", radius, steps)) : cushion(span, "leather", radius, steps);

/** A Prairie easy chair or settee: four square posts, flat arms over slatted sides, a slatted back and loose cushions, `seats` wide. */
export function easyChair({ seats = 1, cover = "wool" }: { seats?: number; cover?: Upholstery } = {}): Piece[] {
  const seat = seats === 1 ? 560 : 520;
  const inner = (seats * seat) / 2;
  const x = inner + 70;
  const [back, front] = [-380, 380];
  const pieces: Piece[] = [];
  for (const side of [-1, 1]) {
    const [x1, x2] = side < 0 ? [-x, -inner] : [inner, x];
    pieces.push(
      block([x1, 0, front - 70, x2, 580, front], "walnut", "y"),
      block([x1, 0, back, x2, 800, back + 70], "walnut", "y"),
      block([side < 0 ? x1 - 25 : x1 - 20, 580, back + 70, side < 0 ? x2 + 20 : x2 + 25, 612, front + 25], "walnut", "z"),
      block([x1 + 10, 150, back + 70, x2 - 10, 230, front - 70], "walnut", "z"),
    );
    for (let z = back + 120; z < front - 110; z += 74) pieces.push(block([x1 + 22, 230, z, x2 - 22, 580, z + 24], "walnut", "y"));
  }
  pieces.push(
    block([-inner, 200, front - 60, inner, 320, front - 20], "walnut"),
    block([-inner, 200, back + 20, inner, 300, back + 50], "walnut"),
    block([-inner, 740, back + 10, inner, 800, back + 55], "walnut"),
    block([-inner, 290, back + 50, inner, 316, front - 60], "ink"),
  );
  for (let at = -inner + 40; at < inner - 50; at += 80) pieces.push(block([at, 300, back + 22, at + 24, 740, back + 46], "walnut", "y"));
  for (let i = 0; i < seats; i++) {
    const left = -inner + i * seat;
    pieces.push(padded([left + 4, 318, back + 70, left + seat - 4, 450, front - 12], cover, 36));
    pieces.push(...place([padded([left + 10, 0, 0, left + seat - 10, 400, 130], cover, 44)], { at: [0, 446, back + 62] }));
  }
  return pieces;
}

/** Wright's high-backed side chair: a tall screen of slats behind a square seat, its back to -z. */
export function slatChair({ cover = "leather" }: { cover?: Upholstery } = {}): Piece[] {
  const [x, z] = [220, 220];
  const pieces: Piece[] = [
    block([-x, 0, -z, -x + 40, 1120, -z + 40], "walnut", "y"),
    block([x - 40, 0, -z, x, 1120, -z + 40], "walnut", "y"),
    block([-x, 0, z - 40, -x + 40, 420, z], "walnut", "y"),
    block([x - 40, 0, z - 40, x, 420, z], "walnut", "y"),
    block([-x, 360, -z + 40, x, 420, z], "walnut"),
    block([-x + 40, 1050, -z + 6, x - 40, 1120, -z + 34], "walnut"),
    block([-x + 40, 180, -z + 6, x - 40, 220, -z + 34], "walnut"),
    padded([-x + 14, 420, -z + 46, x - 14, 470, z - 4], cover, 18, 2),
  ];
  for (let i = 0; i < 6; i++) {
    const at = -x + 62 + i * 54;
    pieces.push(block([at, 220, -z + 12, at + 26, 1050, -z + 28], "walnut", "y"));
  }
  return pieces;
}

/** A small table on a square column and a stepped foot, a little shelf half way up, its top at 560. */
export const sideTable = (): Piece[] => [
  block([-240, 530, -240, 240, 560, 240], "walnut"),
  block([-190, 500, -190, 190, 530, 190], "walnut"),
  block([-32, 60, -32, 32, 500, 32], "walnut", "y"),
  block([-160, 0, -160, 160, 34, 160], "walnut"),
  block([-100, 34, -100, 100, 60, 100], "walnut"),
  block([-120, 262, -120, 120, 276, 120], "walnut"),
];

/** A footstool: a cushion let into a walnut frame. */
export const footstool = (cover: Upholstery = "wool"): Piece[] => [
  ...[[-230, -170], [190, -170], [-230, 130], [190, 130]].map(([x, z]) => block([x, 0, z, x + 40, 260, z + 40], "walnut", "y")),
  block([-240, 220, -180, 240, 300, 180], "walnut"),
  padded([-220, 300, -160, 220, 380, 160], cover, 30),
];

/** A drawer front and its box, slid `out` of a case whose face is at `z`, between x1 and x2 and y1 and y2. */
function drawer([x1, y1, x2, y2]: readonly [number, number, number, number], z: number, out = 0): Piece[] {
  const middle = (x1 + x2) / 2;
  const front = z + out;
  return [
    block([x1, y1, front, x2, y2, front + 16], "walnut"),
    block([middle - 50, (y1 + y2) / 2 - 8, front + 16, middle + 50, (y1 + y2) / 2 + 8, front + 30], "ink"),
    ...(out
      ? [
          block([x1 + 14, y1 + 12, z, x1 + 28, y2 - 16, front], "walnut", "z"),
          block([x2 - 28, y1 + 12, z, x2 - 14, y2 - 16, front], "walnut", "z"),
          block([x1 + 28, y1 + 12, z, x2 - 28, y1 + 22, front], "ink"),
          mapped(cushion([x1 + 50, y1 + 22, z + 10, x2 - 40, y2 - 20, front - 16], "linen", 14), WEAVE),
        ]
      : []),
  ];
}

/** A tall chest of five drawers, its back to the wall. With `open`, the second from the top stands out. */
export function chest({ open = false }: { open?: boolean } = {}): Piece[] {
  const [x, z, top] = [430, 440, 1130];
  const rows = [[90, 310], [320, 530], [540, 740], [750, 930], [940, 1090]] as const;
  return [
    block([-x + 30, 0, 0, x - 30, 80, z - 60], "ink"),
    block([-x, 80, 0, x, top - 30, z - 20], "walnut", "y"),
    block([-x - 20, top - 30, 0, x + 20, top, z + 10], "walnut"),
    ...rows.flatMap(([y1, y2], i) => drawer([-x + 14, y1, x - 14, y2], z - 20, open && i === 3 ? 240 : 0)),
  ];
}

/** A writing desk with two pedestals of drawers either side of the knees, its back to the wall and its top at 750. With `open`, the right top drawer stands out. */
export function desk({ open = false }: { open?: boolean } = {}): Piece[] {
  const [x, depth] = [800, 720];
  const pedestal = 400;
  const face = depth - 50;
  return [
    block([-x, 715, 0, x, 750, depth], "walnut"),
    block([-x + 30, 640, 0, x - 30, 715, face - 6], "walnut"),
    block([-x + pedestal, 200, 20, x - pedestal, 640, 40], "walnut"),
    ...[-x + 30, x - pedestal].flatMap((left) => {
      const right = left + pedestal - 30;
      return [
        block([left + 24, 0, 24, right - 24, 70, face - 30], "ink"),
        block([left, 70, 0, right, 640, face], "walnut", "y"),
        ...[[82, 300], [310, 480]].flatMap(([y1, y2]) => drawer([left + 12, y1, right - 12, y2], face)),
        ...drawer([left + 12, 490, right - 12, 630], face, open && left > 0 ? 210 : 0),
      ];
    }),
  ];
}

/** How a bookcase is filled: its width, its height and its shelves' heights. */
const CASES = {
  narrow: { width: 800, height: 1980, shelves: [90, 470, 830, 1170, 1490, 1770] },
  wide: { width: 1200, height: 1980, shelves: [90, 470, 830, 1170, 1490, 1770] },
  low: { width: 1300, height: 900, shelves: [90, 500] },
} as const;
export type Case = keyof typeof CASES;
const SPINES: readonly Finish[] = ["ivory", "leather", "wool", "stone", "leather", "ink", "ivory", "wool", "stone", "leather", "wool"];
/** A set of five volumes, alike, that stands at the same place in every case: the ones a gap is left by. */
const SET = { shelf: { narrow: 3, wide: 3, low: 1 }, count: 5, width: 40 } as const;

/**
 * An open walnut bookcase, its books drawn from `random`: runs of uneven spines, a few lying flat, and a gap here and
 * there. With `gap`, three of the matching set are gone from the shelf at eye level.
 */
export function bookcase({ size, gap = false, random }: { size: Case; gap?: boolean; random: () => number }): Piece[] {
  const { width, height, shelves } = CASES[size];
  const [x, depth, side] = [width / 2, 320, 28];
  const pieces: Piece[] = [
    block([-x + 20, 0, 0, x - 20, 70, depth - 30], "ink"),
    block([-x, 70, 0, -x + side, height - 30, depth], "walnut", "y"),
    block([x - side, 70, 0, x, height - 30, depth], "walnut", "y"),
    block([-x + side, 70, 0, x - side, height - 30, 14], "walnut", "y"),
    block([-x - (size === "low" ? 16 : 0), height - 30, 0, x + (size === "low" ? 16 : 0), height, depth + 12], "walnut"),
    ...shelves.map((y) => block([-x + side, y - 24, 14, x - side, y, depth - 8], "walnut")),
  ];
  let red = 1;
  /** A spine's finish: red once in a case, as it is the house's one accent. */
  const spine = () => (red && random() < 0.03 ? ((red -= 1), "red" as const) : SPINES[Math.floor(random() * SPINES.length)]);
  shelves.forEach((y, shelf) => {
    const room = (shelves[shelf + 1] ?? height - 6) - 24 - y;
    const end = x - side - 6;
    let at = -x + side + 6;
    if (shelf === SET.shelf[size]) {
      for (let i = 0; i < SET.count; i++) {
        const left = at + i * (SET.width + 2);
        if (gap && i > 1) continue;
        pieces.push(block([left, y, 60, left + SET.width, y + 232, 250], "ivory"), block([left - 0.5, y + 170, 59, left + SET.width + 0.5, y + 200, 252], "red"));
      }
      at += SET.count * (SET.width + 2) + 10;
    }
    while (at < end - 30) {
      const roll = random();
      if (roll < 0.07) {
        at += 70 + Math.round(random() * 90);
        continue;
      }
      if (roll < 0.16 && at + 240 < end) {
        const lying = 2 + Math.floor(random() * 3);
        let base = y;
        for (let i = 0; i < lying && base + 48 < y + room; i++) {
          const thick = 30 + Math.round(random() * 16);
          const long = 190 + Math.round(random() * 40);
          pieces.push(block([at + 4 * i, base, 60, at + long, base + thick, 240], spine()));
          base += thick;
        }
        at += 244;
        continue;
      }
      const thick = 24 + Math.round(random() * 26);
      if (at + thick > end) break;
      const tall = Math.min(room - 14, 186 + Math.round(random() * 84));
      const face = 236 + Math.round(random() * 22);
      pieces.push(block([at, y, 60, at + thick, y + tall, face], spine()));
      at += thick + 2;
    }
  });
  return pieces;
}

/** A longcase clock: a plinth, a trunk with its pendulum behind glass, and a hood with an ivory dial. The hands tell `hour` and `minute`. */
export function tallClock({ hour, minute }: { hour: number; minute: number }): Piece[] {
  return [
    block([-240, 0, 0, 240, 260, 280], "walnut"),
    block([-190, 260, 0, 190, 1420, 240], "walnut", "y"),
    block([-130, 340, 240, 130, 1340, 246], "ink"),
    ...[-150, 130].map((x) => block([x, 320, 240, x + 20, 1360, 256], "walnut", "y")),
    block([-150, 320, 240, 150, 340, 256], "walnut"),
    block([-150, 1340, 240, 150, 1360, 256], "walnut"),
    block([-5, 560, 246, 5, 1340, 250], "stone"),
    cylinder({ x: 0, y: 540, z: 250, radius: 62, length: 8, along: "z" }, "ivory"),
    block([-240, 1420, 0, 240, 1450, 280], "walnut"),
    block([-220, 1450, 0, 220, 1900, 260], "walnut", "y"),
    block([-260, 1900, 0, 260, 1940, 300], "walnut"),
    ...clockFace({ x: 0, y: 1675, z: 260, radius: 170 }, hour, minute),
  ];
}

/** An ivory dial with twelve ink marks and two hands. */
export function clockFace({ x, y, z, radius }: { x: number; y: number; z: number; radius: number }, hour: number, minute: number): Piece[] {
  const stroke = (turn: number, from: number, to: number, thick: number, depth: number) =>
    place([block([-thick / 2, from, 0, thick / 2, to, depth], "ink")], { at: [x, y, z + 8], roll: { pivot: [0, 0, 0], degrees: -turn } });
  return [
    cylinder({ x, y, z: z + 2, radius: radius * 1.1, length: 8, along: "z" }, "ink"),
    cylinder({ x, y, z: z + 4, radius, length: 8, along: "z" }, "ivory"),
    ...Array.from({ length: 12 }, (_, i) => stroke(i * 30, radius * 0.78, radius * 0.94, radius * 0.05, 1)).flat(),
    ...stroke((hour % 12) * 30 + minute / 2, -radius * 0.12, radius * 0.5, radius * 0.1, 3),
    ...stroke(minute * 6, -radius * 0.12, radius * 0.76, radius * 0.06, 5),
  ];
}

/** A standard lamp: a square column on a stepped foot under a wide shade. */
export const floorLamp = (): Piece[] => [
  block([-160, 0, -160, 160, 30, 160], "walnut"),
  block([-110, 30, -110, 110, 60, 110], "walnut"),
  block([-22, 60, -22, 22, 1560, 22], "walnut", "y"),
  block([-150, 1180, -150, 150, 1196, 150], "walnut"),
  cushion([-190, 1330, -190, 190, 1530, 190], "glow", 6),
  block([-230, 1530, -230, 230, 1552, 230], "walnut"),
];
export const FLOOR_LAMP_GLOW = [0, 1430, 0] as const;

type Mat = { x1: number; y1: number; x2: number; y2: number };
/** A moon over a lake between two shores. */
export const lake = ({ x1, y1, x2, y2 }: Mat, z: number): Piece[] => {
  const horizon = y1 + (y2 - y1) * 0.42;
  const middle = (x1 + x2) / 2;
  return [
    facing([[x1, horizon], [x1, horizon + 70], [x1 + 90, horizon + 104], [middle - 20, horizon]], z, "ink"),
    facing([[middle + 30, horizon], [x2 - 90, horizon + 60], [x2, horizon + 40], [x2, horizon]], z, "ink"),
    facing([[x1, y1], [x1, y1 + 60], [x1 + 120, y1]], z, "ink"),
    cylinder({ x: middle + 70, y: y2 - 66, z, radius: 34, length: 1, along: "z" }, "ivory"),
    ...[0.12, 0.2, 0.3].map((share, i) => {
      const y = horizon - (y2 - y1) * share;
      return facing([[middle + 30 - i * 14, y], [middle + 110 + i * 14, y], [middle + 110 + i * 14, y + 9], [middle + 30 - i * 14, y + 9]], z, "ivory");
    }),
  ];
};
/** Three firs on a snowy rise. */
export const firs = ({ x1, y1, x2, y2 }: Mat, z: number): Piece[] => {
  const tree = (x: number, foot: number, height: number) => [
    ...[0, 1, 2].map((tier) => {
      const half = height * (0.24 - tier * 0.055);
      const base = foot + height * (0.12 + tier * 0.26);
      return facing([[x - half, base], [x + half, base], [x, base + height * 0.42]], z + tier * 0.4, "ink");
    }),
    facing([[x - 5, foot], [x + 5, foot], [x + 5, foot + height * 0.14], [x - 5, foot + height * 0.14]], z, "ink"),
  ];
  const tall = y2 - y1;
  const wide = x2 - x1;
  return [
    facing([[x1, y1], [x1, y1 + tall * 0.16], [x1 + wide * 0.5, y1 + tall * 0.24], [x2, y1 + tall * 0.12], [x2, y1]], z - 0.4, "ivory"),
    ...tree(x1 + wide * 0.28, y1 + tall * 0.18, tall * 0.52),
    ...tree(x1 + wide * 0.56, y1 + tall * 0.2, tall * 0.7),
    ...tree(x1 + wide * 0.82, y1 + tall * 0.13, tall * 0.4),
  ];
};
/** An abstract of squares and rules, after Wright's windows. */
export const squares = ({ x1, y1, x2, y2 }: Mat, z: number): Piece[] => {
  const middle = (x1 + x2) / 2;
  const box = (a: number, b: number, c: number, d: number, finish: Finish, lift = 0) => facing([[a, b], [c, b], [c, d], [a, d]], z + lift, finish);
  return [
    ...[-60, -20, 20, 60].map((at) => box(middle + at - 3, y1, middle + at + 3, y2, "ink")),
    box(x1, y1 + 60, x2, y1 + 66, "ink"),
    box(x1, y2 - 90, x2, y2 - 84, "ink"),
    box(middle - 60, y2 - 160, middle + 60, y2 - 40, "ivory", 0.4),
    box(middle - 34, y2 - 134, middle + 34, y2 - 66, "red", 0.8),
    box(middle - 100, y1 + 40, middle - 60, y1 + 80, "ink", 0.4),
    box(middle + 60, y1 + 40, middle + 100, y1 + 80, "ink", 0.4),
  ];
};

/** A wreath of dark leaves with red berries and a ribbon, hung by its middle on a wall. */
export function wreath(): Piece[] {
  const pieces: Piece[] = [];
  for (let i = 0; i < 44; i++) {
    const turn = (i * 360) / 44;
    const reach = 150 + (i % 3) * 22;
    const t = (turn * Math.PI) / 180;
    pieces.push(
      ...place([facing([[-17, 0], [0, 26], [17, 0], [0, -74]], 0, "ink")], {
        at: [reach * Math.cos(t), reach * Math.sin(t), 14 + (i % 4) * 7],
        roll: { pivot: [0, 0, 0], degrees: turn + (i % 2 ? 35 : 145) },
      }),
    );
    if (i % 5 === 0) pieces.push(ball({ x: 166 * Math.cos(t), y: 166 * Math.sin(t), z: 44, radius: 11 }, "red"));
  }
  pieces.push(
    facing([[-6, -160], [-62, -120], [-62, -196]], 48, "red"),
    facing([[6, -160], [62, -196], [62, -120]], 48, "red"),
    facing([[-8, -164], [-44, -300], [-14, -290]], 47, "red"),
    facing([[8, -164], [14, -290], [44, -300]], 47, "red"),
    block([-12, -176, 40, 12, -146, 54], "red"),
  );
  return pieces;
}

/**
 * A dining table on two slab trestles joined by a stretcher, `length` long, its top at 750. Its long sides, where the
 * diners sit, face +z and -z.
 */
export function diningTable({ length, depth = 1000 }: { length: number; depth?: number }): Piece[] {
  const [x, z] = [length / 2, depth / 2];
  const leg = x - 330;
  return [
    block([-x, 710, -z, x, 750, z], "walnut"),
    block([-x + 90, 660, -z + 90, x - 90, 710, z - 90], "walnut"),
    ...[-1, 1].flatMap((side) => [
      block([side * leg - 45, 60, -z + 220, side * leg + 45, 660, z - 220], "walnut", "y"),
      block([side * leg - 70, 0, -z + 120, side * leg + 70, 60, z - 120], "walnut", "z"),
      block([side * (leg + 75) - 30, 230, -26, side * (leg + 75) + 30, 290, 26], "walnut"),
    ]),
    block([-leg + 45, 200, -40, leg - 45, 320, 40], "walnut"),
  ];
}

/** The linen runner down a dining table's middle, hanging over both its ends, with a woven border at each: too thin to stand a thing off the top. */
export function tableRunner(length: number): Piece[] {
  const x = length / 2;
  const [wide, thin, drop] = [170, 0.6, 210];
  const cloth = (span: Span) => mapped(block(span, "linen"), WEAVE);
  return [
    cloth([-x, 750, -wide, x, 750 + thin, wide]),
    ...[-1, 1].flatMap((side) => {
      const end = (from: number, to: number, low: number, high: number, finish: Finish) =>
        block([Math.min(side * (x + from), side * (x + to)), low, -wide, Math.max(side * (x + from), side * (x + to)), high, wide], finish);
      return [
        mapped(end(0, 3, 750 - drop, 750 + thin, "linen"), WEAVE),
        end(3, 4, 750 - drop + 30, 750 - drop + 50, "red"),
        end(3, 4, 750 - drop + 62, 750 - drop + 68, "ink"),
      ];
    }),
  ];
}

const SIDEBOARDS = { long: { width: 1800, plates: 6 }, short: { width: 1400, plates: 4 } } as const;
export type Sideboard = keyof typeof SIDEBOARDS;

/**
 * A walnut sideboard, its back to the wall and its top at 900: a panelled door at each end, three drawers between them,
 * and a gallery behind with a row of plates standing on its ledge. With `open`, the top drawer stands out; with `gap`,
 * one plate is gone from the row.
 */
export function sideboard({ size, open = false, gap = false }: { size: Sideboard; open?: boolean; gap?: boolean }): Piece[] {
  const { width, plates } = SIDEBOARDS[size];
  const [x, face, ledge] = [width / 2, 420, 1180];
  const door = Math.round(width * 0.31);
  const inner = x - door;
  const pitch = (width - 160) / plates;
  return [
    block([-x + 40, 0, 0, x - 40, 90, face - 50], "ink"),
    block([-x, 90, 0, x, 865, face], "walnut"),
    block([-x - 30, 865, 0, x + 30, 900, face + 40], "walnut"),
    ...[-1, 1].flatMap((side) => {
      const [a, b] = side < 0 ? [-x + 12, -inner - 8] : [inner + 8, x - 12];
      const pull = side < 0 ? b - 48 : a + 28;
      return [
        block([a, 110, face, b, 850, face + 16], "walnut", "y"),
        block([a + 70, 180, face + 16, b - 70, 780, face + 19], "walnut", "y"),
        block([a + 86, 196, face + 19, b - 86, 764, face + 20], "ink"),
        block([a + 94, 204, face + 20, b - 94, 756, face + 22], "walnut", "y"),
        block([pull, 440, face + 16, pull + 20, 560, face + 32], "ink"),
      ];
    }),
    ...[[110, 370], [380, 620], [630, 850]].flatMap(([y1, y2], i) => drawer([-inner + 6, y1, inner - 6, y2], face, open && i === 2 ? 230 : 0)),
    block([-x, 900, 0, x, ledge - 24, 16], "walnut"),
    ...[-x, x - 30].map((left) => block([left, 900, 16, left + 30, ledge - 24, 90], "walnut", "y")),
    block([-x - 14, ledge - 24, 0, x + 14, ledge, 104], "walnut"),
    block([-x - 14, ledge, 92, x + 14, ledge + 12, 104], "walnut"),
    ...Array.from({ length: plates }, (_, i) => (gap && i === 1 ? [] : place(standingPlate(), { at: [-x + 80 + pitch * (i + 0.5), ledge + 92, 30] }))).flat(),
  ];
}

/** A disc's outline, or, with an `inner` radius, a ring's: round the outside and back along the inside. */
function ringOf(outer: number, inner = 0, sides = 20): Flat {
  const round = (radius: number) => Array.from({ length: sides + 1 }, (_, i) => [radius * Math.cos((i * 2 * Math.PI) / sides), radius * Math.sin((i * 2 * Math.PI) / sides)] as const);
  return inner ? [...round(outer), ...round(inner).reverse()] : round(outer).slice(0, -1);
}

/** A plate standing on its edge against a wall, its middle at the origin and an ink ring round its well. */
const standingPlate = (): Piece[] => [
  cylinder({ x: 0, y: 0, z: 0, radius: 92, length: 12, along: "z", segments: 20 }, "ivory"),
  facing(ringOf(66, 60), 6.5, "ink"),
  facing(ringOf(14), 6.5, "red"),
];
