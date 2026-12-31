import type { Box } from "../../schema";
import { block, cylinder, mapped, mound, pane, type Piece, place, type Span, thread } from "../../kit/build";
import { bookRow, candle, card, roomKey, stationery, teaTray, telephone, wireless } from "../../kit/dressing";
import {
  barrelChair,
  bed,
  cabinet,
  coverlet,
  headboard,
  hill,
  lowTable,
  luggage,
  mirror,
  nightTable,
  picture,
  rug,
  RUG_SIZE,
  smallLamp,
  smallLampWash,
  SQUARE_LAMP_GLOW,
  squareLamp,
  squareLampWash,
  windowSeat,
} from "../../kit/furniture";
import { BAND, CEILING, ceilingLight, door as kitDoor, fire, GLASS, hearth, HEARTH_GLOW, leadedWindow, night, reveal, SHELF, WALL } from "../../kit/shell";
import { scene } from "./scene";

const change = (key: string) => {
  const found = scene.changes.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`no change "${key}"`);
  return found;
};
const middle = ({ min, max }: Box) => [(min.x + max.x) / 2, (min.z + max.z) / 2] as const;

/** The back wall, the side walls' inner faces, and the wall the door is hung in, 60 thinner than the window's. */
const BACK = -2400;
const RIGHT = 2700;
const LEFT = { inner: -2700, outer: -2900 } as const;
const BREAST = { x: 1200, front: -2000 } as const;
const FIRE = { low: 240, high: 768 } as const;
/** The window's pair of casements and the door, by where they stand along their walls. */
const WINDOW = { z: -1150, z1: -1750, z2: -550 } as const;
const DOOR = { z: 1350, z1: 900, z2: 1800, top: BAND.low - 70 } as const;

/** Stands a kit piece against a wall, its middle at `along`: on the back wall by x, on the side walls by z. */
const onBack = (pieces: Piece[], along: number, y = 0) => place(pieces, { at: [along, y, BACK] });
const onRight = (pieces: Piece[], along: number, y = 0) => place(pieces, { at: [RIGHT, y, along], yaw: -90 });
const onLeft = (pieces: Piece[], along: number, y = 0) => place(pieces, { at: [LEFT.inner, y, along], yaw: 90 });

const LAMP = [2100, 750, -2200] as const;
const BEDSIDE = [-2460, 500, 260] as const;
const raised = ([x, y, z]: readonly [number, number, number], glow: readonly [number, number, number]) =>
  [x + glow[0], y + glow[1], z + glow[2]] as const;

/** Where the lamps' and the fire's light comes from, in scene millimetres. */
export const GLOWS = {
  lamp: raised(LAMP, SQUARE_LAMP_GLOW),
  bedside: [-2460, 770, 300],
  fire: raised([0, 0, BACK], HEARTH_GLOW),
} as const;

/**
 * The room's own shell, drawn here so the walls can have the window and the door cut through: an oak board floor, plaster
 * walls and ceiling, and outside the window the night. None of it casts a shadow; the catchers take the furniture's.
 */
export function shellPieces(): Piece[] {
  const { min, max } = scene.bounds;
  const [o1, o2, sill, head] = [WINDOW.z1 - 40, WINDOW.z2 + 40, 880, BAND.low];
  const wall = (span: Span) => mapped(block(span, "plaster"), { size: [1400, 1400] });
  return [
    mapped(block([LEFT.inner, -20, min.z, RIGHT, 0, max.z], "oak"), { size: [1600, 1600] }),
    wall([LEFT.inner, CEILING, min.z, RIGHT, CEILING + 20, max.z]),
    wall([LEFT.inner, 0, min.z - 20, RIGHT, CEILING, min.z]),
    wall([LEFT.outer, 0, min.z, LEFT.inner, CEILING, DOOR.z1]),
    wall([LEFT.outer, 0, DOOR.z2, LEFT.inner, CEILING, max.z]),
    wall([LEFT.outer, DOOR.top, DOOR.z1, LEFT.inner, CEILING, DOOR.z2]),
    wall([LEFT.inner, 0, max.z, RIGHT, CEILING, max.z + 20]),
    wall([RIGHT, 0, min.z, RIGHT + WALL, CEILING, o1]),
    wall([RIGHT, 0, o2, RIGHT + WALL, CEILING, max.z]),
    wall([RIGHT, 0, o1, RIGHT + WALL, sill, o2]),
    wall([RIGHT, head, o1, RIGHT + WALL, CEILING, o2]),
    ...onRight([...night(), ...reveal()], WINDOW.z),
    ...[-1100, 1100].flatMap((x) => place(ceilingLight(), { at: [x, 0, -700] })),
  ];
}

/** The walnut lines of the back wall: the shelf from wall to wall across the breast, the datum band and the skirting. */
function lines(): Piece[] {
  const { x } = BREAST;
  return [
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

const books = () =>
  place(bookRow([[36, 250, "ivory"], [30, 228, "red"], [42, 270, "stone"], [28, 214, "ivory"], [34, 240, "wool"]]), {
    at: [-2620, SHELF.high, -2390],
  });

/** Christmas cards standing open on the shelf over the hearth. */
const cards = () =>
  ([[-820, 12, "ivory"], [-700, -18, "red"], [-560, 8, "ivory"], [540, -10, "ivory"]] as const).flatMap(([x, yaw, finish]) =>
    place(card(finish), { at: [x, SHELF.high, -1920], yaw }),
  );

/** The room's door, in the left wall near the corridor, with its number. */
export const door = () => onLeft(kitDoor("12"), DOOR.z);

/** The glass, in the room's space. */
const PANE = RIGHT - GLASS;

/**
 * The window's snow. At ten, snow is falling and a thin line of it lies along the outer sill. By morning the frost has
 * crusted over the meeting stiles and spread across both leaves (a drawn map of crystals), and a smooth drift is
 * banked against the foot of the panes outside, with no mark in it.
 */
function snow(altered: boolean): Piece[] {
  const { after } = change("window");
  const [z1, z2] = [after!.min.z, after!.max.z];
  const sill = 900;
  if (!altered) return [block([PANE + 20, sill - 20, z1, PANE + 45, sill - 2, z2], "snow")];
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
    PANE - 12,
    "frost",
  );
  return [
    { ...frost, map: { size: [600, 980], origin: [join - 300, 920] } },
    ...[PANE + 14, PANE + 24, PANE + 34, PANE + 44].map((x) => pane(drift, x, "drift")),
    block([PANE + 14, sill - 20, z1, PANE + 45, sill + 60, z2], "drift"),
  ];
}

/** At ten the fire is burning on the grate; in the morning it is a deep bed of ash, two burnt ends and a still ribbon of smoke. */
function hearthFire(altered: boolean): Piece[] {
  if (!altered) return onBack(fire(), 0);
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

/** The candle on the shelf over the hearth: burnt down by a third between ten and morning. */
function shelfCandle(altered: boolean): Piece[] {
  const { before, after } = change("candle");
  const [x, z] = middle(before!);
  return place(candle({ height: (altered ? after! : before!).max.y - SHELF.high, burnt: altered }), { at: [x, SHELF.high, z] });
}

function chair(altered: boolean): Piece[] {
  const { before, after } = change("chair");
  const [x, z] = middle(altered ? after! : before!);
  return place(barrelChair(), { at: [x, 0, z], yaw: altered ? -42 : -60 });
}

const BED = { z: -750, width: 1420 } as const;

/** The coverlet; altered, its far corner is turned back. */
function bedCover(altered: boolean): Piece[] {
  const { before } = change("coverlet");
  return onLeft(coverlet({ width: BED.width, turned: altered ? before!.max.x - before!.min.x : 0 }), BED.z);
}

const RUG = { at: [200, -450], size: RUG_SIZE } as const;

/** The rug; altered, its front corner is turned over. */
function floorRug(altered: boolean): Piece[] {
  const { before } = change("rug");
  const [x, z] = RUG.at;
  return place(rug({ ...RUG, turned: altered ? before!.max.x - before!.min.x : 0 }), { at: [x, 0, z] });
}

/** The print over the left cabinet; altered, it hangs crooked from its nail. */
function print(altered: boolean): Piece[] {
  const { min, max } = change("print").before!;
  const [width, height] = [max.x - min.x, max.y - min.y];
  const pieces = picture({ width, height, draw: hill });
  return place(pieces, {
    at: [(min.x + max.x) / 2, (min.y + max.y) / 2, min.z],
    roll: altered ? { pivot: [0, height / 2 + 30, max.z - min.z], degrees: 4 } : undefined,
  });
}

/** Everything that is the same in both rooms. */
export function fixedPieces(): Piece[] {
  return [
    ...onBack(hearth({ origin: [-BREAST.x, FIRE.low] }), 0),
    ...onBack(cabinet({ width: 1200 }), -2100),
    ...onBack(cabinet({ width: 1200 }), 2100),
    ...lines(),
    ...books(),
    ...cards(),
    ...place(wireless(), { at: [-2360, 750, -2340] }),
    ...place(squareLamp(), { at: LAMP }),
    ...onBack(squareLampWash(), LAMP[0], LAMP[1]),
    ...place(stationery(), { at: [1720, 750, -2220] }),
    ...onBack(mirror({ width: 680, height: 480 }), 2100, 1640),
    ...onLeft(headboard(1800), -800),
    ...onLeft(bed({ width: BED.width }), BED.z),
    ...place(nightTable(), { at: [-2465, 0, 100] }),
    ...place(smallLamp(), { at: BEDSIDE }),
    ...onLeft(smallLampWash(), BEDSIDE[2], BEDSIDE[1]),
    ...place(telephone(), { at: [-2355, 500, 425] }),
    ...place(roomKey(), { at: [-2620, 500, 130] }),
    ...place(lowTable(), { at: [-100, 0, -850] }),
    ...place(teaTray(), { at: [-460, 360, -830] }),
    ...place(luggage(), { at: [1850, 0, 490] }),
    ...door(),
    ...onRight([...leadedWindow(), ...windowSeat(1400)], WINDOW.z),
  ];
}

/**
 * Each change's pieces in one room, by the change's key. The rug is drawn whole by its change, since the turned corner
 * cuts its field; it takes no silhouette.
 */
export function changedPieces(altered: boolean) {
  return {
    window: snow(altered),
    fire: hearthFire(altered),
    candle: shelfCandle(altered),
    chair: chair(altered),
    coverlet: bedCover(altered),
    rug: floorRug(altered),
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
  [-1100, 14, -1400, 1500, 14, 500],
  [-700, 361, -1080, 500, 361, -620],
];
