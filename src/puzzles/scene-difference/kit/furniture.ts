import { arcBand, block, cushion, cylinder, facing, mapped, type Mapping, type Piece, place, slab, type Span } from "./build";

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

/** Wright's barrel chair: a slatted half-drum round a round seat, its back to -z. */
export function barrelChair(): Piece[] {
  const pieces: Piece[] = [
    arcBand({ inner: 270, outer: 310, from: 0, to: 360, y: 300, height: 100 }, "walnut"),
    arcBand({ inner: 270, outer: 310, from: 95, to: 265, y: 720, height: 70 }, "walnut"),
    cylinder({ x: 0, y: 380, z: 0, radius: 275, length: 20 }, "walnut"),
    wool(cushion([-250, 400, -250, 250, 460, 250], "wool", 30)),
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
 */
export function rug({ size: [width, depth], at: [cx, cz], turned = 0 }: { size: readonly [number, number]; at: readonly [number, number]; turned?: number }): Piece[] {
  const [x1, z1, x2, z2] = [-width / 2, -depth / 2, width / 2, depth / 2];
  const thick = 12;
  const map: Mapping = { size: [width, depth], origin: [cx + x1, -(cz + z2)] };
  const outline = clip([[x1, z1], [x2, z1], [x2, z2], [x1, z2]], (x, z) => (turned ? x - x1 + (z2 - z) - turned : 1));
  return [
    mapped(slab(outline, 0, thick, "rug"), map),
    ...(turned ? [mapped(slab([[x1 + turned, z2], [x1, z2 - turned], [x1 + turned, z2 - turned]], thick + 1, 10, "rug"), map)] : []),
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
