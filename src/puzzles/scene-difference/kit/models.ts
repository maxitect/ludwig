import { mulberry32 } from "../../_shared/prng";
import type { Placement } from "../schema";
import { block, type Finish, type Piece, place, type Span } from "./build";
import * as dressing from "./dressing";
import * as furniture from "./furniture";
import type { Glow } from "./kit-room";
import { door, doorHole, fire, hearth, HEARTH_GLOW, leadedWindow, logBasket, night, reveal, SHELF, windowHole } from "./shell";
import type { RugDesign } from "./maps";
import type { Opening } from "./walls";

/** What a kit piece draws, about its own origin. */
export type Model = {
  pieces: Piece[];
  /** What casts no shadow and belongs to no box: a lamp's light on the wall, the night outside a window. */
  quiet?: Piece[];
  /** What is too fine to cast: the hard shadow map breaks a leaf's or a twig's shadow into specks. */
  fine?: Piece[];
  /** Its lit tops, and faces turned to +z, that take the key light's shadow. */
  catchers?: Span[];
  glow?: Glow;
  opening?: Opening;
  /** Which rug the room's one drawn map holds. */
  rug?: RugDesign;
};

/** Where a piece stands. Only what must know its place reads it: a rug's map, and the books in a case. */
type At = Pick<Placement, "x" | "z">;
type Entry<V extends string, S extends string> = {
  variants: readonly V[];
  /** What the piece can change into, beside `rest`. */
  states: readonly S[];
  build(variant: V, state: S | "rest", at: At): Model;
  /** What a state changes, for a piece redrawn whole by it (a coverlet, a rug); any other is measured. */
  extent?(variant: V): Span;
};

const entry = <const V extends string, const S extends string>(entry: Entry<V, S>) => entry;

const top = (x1: number, z1: number, x2: number, z2: number, y: number): Span => [x1, y + 1, z1, x2, y + 1, z2];

/** How far back a coverlet's corner is turned, and a rug's. */
const FOLD = { coverlet: 460, rug: 330 } as const;
const BEDS = { single: 1000, double: 1420 } as const;
const DINING = { six: 2200, four: 1640 } as const;
const RUGS = { large: furniture.RUG_SIZE, small: [2000, 1462], "large-lattice": furniture.RUG_SIZE, "small-lattice": [2000, 1462] } as const;
const HEARTHS = { brick: { breast: 2400, face: "brick" }, "brick-narrow": { breast: 1900, face: "brick" }, plaster: { breast: 2100, face: "plaster" } } as const;
const PICTURES = {
  hill: { width: 400, height: 520, draw: furniture.hill },
  firs: { width: 400, height: 520, draw: furniture.firs },
  squares: { width: 420, height: 560, draw: furniture.squares },
  lake: { width: 640, height: 460, draw: furniture.lake },
} as const;
const ROWS: Record<"five" | "seven", readonly (readonly [number, number, Finish])[]> = {
  five: [[36, 250, "ivory"], [30, 228, "red"], [42, 270, "stone"], [28, 214, "leather"], [34, 240, "wool"]],
  seven: [[44, 230, "leather"], [44, 230, "leather"], [44, 230, "leather"], [30, 206, "ivory"], [38, 262, "stone"], [26, 196, "red"], [40, 244, "ivory"]],
};

/**
 * Every piece a plan can place, by key: its variants, the states a difference can put it in, and its drawing. Variants
 * are a fixed list, never a free number, so a placement is a handful of keys and whole numbers.
 */
export const KIT = {
  hearth: entry({
    variants: ["brick", "brick-narrow", "plaster"],
    states: [],
    build: (variant) => {
      const { breast, face } = HEARTHS[variant];
      const x = breast / 2;
      return {
        pieces: [
          ...hearth({ breast, face, basket: false }),
          ...fire(),
          block([-x - 20, SHELF.low, 0, x + 20, SHELF.high, 580], "walnut"),
        ],
        catchers: [
          [-x, SHELF.high, 402, x, 2700, 402],
          [-x, 848, 402, x, SHELF.low, 402],
          [-x, 240, 402, -650, 848, 402],
          [650, 240, 402, x, 848, 402],
          top(-x - 320, 0, x + 320, 920, 240),
          top(-x - 20, 400, x + 20, 580, SHELF.high),
        ],
        glow: { kind: "fire", at: HEARTH_GLOW },
        opening: { skirting: [-x - 300, x + 300], band: [-x, x] },
      };
    },
  }),
  window: entry({
    variants: ["pair", "triple"],
    states: [],
    build: (variant) => {
      const leaves = variant === "pair" ? 2 : 3;
      const half = leaves * 300;
      return {
        pieces: leadedWindow(leaves),
        quiet: [...night(), ...reveal(leaves), block([-half, 880, -45, half, 898, -20], "snow")],
        opening: { hole: windowHole(leaves) },
      };
    },
  }),
  door: entry({
    variants: ["plain", "seven", "seventeen"],
    states: [],
    build: (variant) => ({ pieces: door({ plain: "", seven: "7", seventeen: "17" }[variant]), opening: { hole: doorHole, skirting: [-520, 520] } }),
  }),
  "wall-shelf": entry({
    variants: ["short", "medium"],
    states: [],
    build: (variant) => {
      const x = variant === "short" ? 450 : 600;
      return { pieces: [block([-x, 0, 0, x, 50, 220], "walnut")], catchers: [top(-x, 0, x, 220, 50)] };
    },
  }),
  bookcase: entry({
    variants: ["narrow", "wide", "low"],
    states: ["gap"],
    build: (size, state, { x, z }) => ({
      pieces: furniture.bookcase({ size, gap: state === "gap", random: mulberry32(Math.abs(x * 7919 + z * 104729)) }),
      catchers: size === "low" ? [top(-666, 0, 666, 332, 900)] : [],
    }),
  }),
  cabinet: entry({
    variants: ["two-door", "three-door"],
    states: [],
    build: (variant) => {
      const [width, doors] = variant === "two-door" ? [1100, 2] : [1600, 3];
      return { pieces: furniture.cabinet({ width, doors }), catchers: [top(-width / 2, 0, width / 2, 420, 750)] };
    },
  }),
  chest: entry({
    variants: ["five-drawer"],
    states: ["drawer-open"],
    build: (_, state) => ({ pieces: furniture.chest({ open: state === "drawer-open" }), catchers: [top(-450, 0, 450, 450, 1130)] }),
  }),
  desk: entry({
    variants: ["pedestal"],
    states: ["drawer-open"],
    build: (_, state) => ({ pieces: furniture.desk({ open: state === "drawer-open" }), catchers: [top(-800, 0, 800, 720, 750)] }),
  }),
  bed: entry({
    variants: ["single", "double"],
    states: ["turned-back"],
    build: (variant, state) => {
      const width = BEDS[variant];
      return {
        pieces: [
          ...furniture.headboard(width + 80),
          ...furniture.bed({ width, pillows: variant === "single" ? 1 : 2 }),
          ...furniture.coverlet({ width, turned: state === "turned-back" ? FOLD.coverlet : 0 }),
        ],
      };
    },
    extent: (variant) => {
      const edge = BEDS[variant] / 2 + 10;
      return [edge - FOLD.coverlet, 290, 400, edge, 505, 400 + FOLD.coverlet];
    },
  }),
  "night-table": entry({ variants: ["one-drawer"], states: [], build: () => ({ pieces: furniture.nightTable(), catchers: [top(-215, 0, 215, 400, 500)] }) }),
  "low-table": entry({
    variants: ["long", "square"],
    states: [],
    build: (variant) => {
      const [width, depth] = variant === "long" ? [1200, 460] : [760, 620];
      return { pieces: furniture.lowTable({ width, depth }), catchers: [top(-width / 2, -depth / 2, width / 2, depth / 2, 360)] };
    },
  }),
  "side-table": entry({ variants: ["square"], states: [], build: () => ({ pieces: furniture.sideTable(), catchers: [top(-240, -240, 240, 240, 560)] }) }),
  "dining-table": entry({
    variants: ["six", "four"],
    states: [],
    build: (variant) => {
      const length = DINING[variant];
      return { pieces: furniture.diningTable({ length }), quiet: furniture.tableRunner(length), catchers: [top(-length / 2, -500, length / 2, 500, 750)] };
    },
  }),
  sideboard: entry({
    variants: ["long", "short"],
    states: ["drawer-open", "plate-gone"],
    build: (size, state) => {
      const x = size === "long" ? 930 : 730;
      return {
        pieces: furniture.sideboard({ size, open: state === "drawer-open", gap: state === "plate-gone" }),
        catchers: [top(-x, 16, x, 460, 900), [-x + 60, 900, 17, x - 60, 1156, 17]],
      };
    },
  }),
  "window-seat": entry({ variants: ["short", "long"], states: [], build: (variant) => ({ pieces: furniture.windowSeat(variant === "short" ? 1400 : 2000) }) }),
  "barrel-chair": entry({ variants: ["wool"], states: [], build: () => ({ pieces: furniture.barrelChair({ round: true }) }) }),
  "easy-chair": entry({ variants: ["wool", "leather"], states: [], build: (cover) => ({ pieces: furniture.easyChair({ cover }) }) }),
  settee: entry({ variants: ["wool", "leather"], states: [], build: (cover) => ({ pieces: furniture.easyChair({ cover, seats: 3 }) }) }),
  "slat-chair": entry({ variants: ["leather", "wool"], states: [], build: (cover) => ({ pieces: furniture.slatChair({ cover }) }) }),
  footstool: entry({ variants: ["wool", "leather"], states: [], build: (cover) => ({ pieces: furniture.footstool(cover) }) }),
  luggage: entry({ variants: ["suitcase"], states: [], build: () => ({ pieces: furniture.luggage() }) }),
  "tall-clock": entry({ variants: ["ten", "four"], states: [], build: (variant) => ({ pieces: furniture.tallClock(variant === "ten" ? { hour: 10, minute: 8 } : { hour: 4, minute: 40 }) }) }),
  "floor-lamp": entry({ variants: ["square"], states: [], build: () => ({ pieces: furniture.floorLamp(), glow: { kind: "lamp", at: furniture.FLOOR_LAMP_GLOW } }) }),
  "small-lamp": entry({
    variants: ["free", "by-wall"],
    states: [],
    build: (variant) => ({
      pieces: furniture.smallLamp(),
      quiet: variant === "by-wall" ? place(furniture.smallLampWash(), { at: [0, 0, -240] }) : [],
      glow: { kind: "small-lamp", at: furniture.SMALL_LAMP_GLOW },
    }),
  }),
  rug: entry({
    variants: ["large", "small", "large-lattice", "small-lattice"],
    states: ["corner-turned"],
    build: (variant, state, { x, z }) => {
      const [width, depth] = RUGS[variant];
      return {
        pieces: furniture.rug({ size: [width, depth], at: [x, z], turned: state === "corner-turned" ? FOLD.rug : 0, back: "linen" }),
        catchers: [top(-width / 2, -depth / 2, width / 2, depth / 2, 13)],
        rug: variant.endsWith("lattice") ? "lattice" : "panel",
      };
    },
    extent: (variant) => {
      const [width, depth] = RUGS[variant];
      return [-width / 2, 0, depth / 2 - FOLD.rug, FOLD.rug - width / 2, 23, depth / 2];
    },
  }),
  picture: entry({
    variants: ["hill", "firs", "squares", "lake"],
    states: ["crooked"],
    build: (variant, state) => {
      const { height } = PICTURES[variant];
      const pieces = furniture.picture(PICTURES[variant]);
      return { pieces: state === "crooked" ? place(pieces, { at: [0, 0, 0], roll: { pivot: [0, height / 2 + 30, 25], degrees: 6 } }) : pieces };
    },
  }),
  mirror: entry({ variants: ["wide", "tall"], states: [], build: (variant) => ({ pieces: furniture.mirror(variant === "wide" ? { width: 680, height: 480 } : { width: 460, height: 640 }) }) }),
  wreath: entry({ variants: ["berries"], states: [], build: () => ({ pieces: [], fine: furniture.wreath() }) }),
  "log-basket": entry({ variants: ["ash"], states: [], build: () => ({ pieces: logBasket() }) }),
  books: entry({
    variants: ["five", "seven"],
    states: ["fewer"],
    build: (variant, state) => {
      const row = ROWS[variant];
      const wide = row.reduce((total, [width]) => total + width + 2, 0);
      const spines = state === "fewer" ? row.slice(0, variant === "five" ? 3 : 4) : row;
      return { pieces: place(dressing.bookRow(spines, 150), { at: [-Math.round(wide / 2), 0, -75] }) };
    },
  }),
  "book-pile": entry({ variants: ["three", "four"], states: ["fewer"], build: (variant, state) => ({ pieces: dressing.bookPile((variant === "three" ? 3 : 4) - (state === "fewer" ? 2 : 0)) }) }),
  "open-book": entry({ variants: ["leather"], states: [], build: () => ({ pieces: dressing.openBook() }) }),
  candle: entry({
    variants: ["ivory", "red"],
    states: ["burnt"],
    build: (wax, state) => ({ pieces: dressing.candle(state === "burnt" ? { height: 175, burnt: true, wax } : { height: 335, wax }) }),
  }),
  cards: entry({
    variants: ["three", "two"],
    states: ["fewer"],
    build: (variant, state) => {
      const standing = ([[-120, 10, "ivory"], [10, -14, "ivory"], [140, 8, "red"]] as const).slice(variant === "three" ? 0 : 1);
      return { pieces: standing.slice(0, standing.length - (state === "fewer" ? 1 : 0)).flatMap(([x, yaw, finish]) => place(dressing.card(finish), { at: [x, 0, 0], yaw })) };
    },
  }),
  wireless: entry({ variants: ["walnut"], states: [], build: () => ({ pieces: place(dressing.wireless(), { at: [0, 0, -100] }) }) }),
  stationery: entry({ variants: ["blotter"], states: [], build: () => ({ pieces: dressing.stationery() }) }),
  telephone: entry({ variants: ["dial"], states: [], build: () => ({ pieces: dressing.dialTelephone() }) }),
  "room-key": entry({ variants: ["red-fob"], states: [], build: () => ({ pieces: place(dressing.roomKey(), { at: [-30, 0, -60] }) }) }),
  "tea-tray": entry({
    variants: ["two-cups"],
    states: ["one-cup"],
    build: (_, state) => ({ pieces: dressing.teaTray(state === "one-cup" ? 1 : 2) }),
  }),
  "place-setting": entry({
    variants: ["stoneware"],
    states: ["no-goblet", "no-napkin"],
    build: (_, state) => ({ pieces: dressing.placeSetting({ goblet: state !== "no-goblet", napkin: state !== "no-napkin" }) }),
  }),
  "fruit-bowl": entry({ variants: ["stoneware"], states: ["fewer"], build: (_, state) => ({ pieces: dressing.fruitBowl(state === "fewer") }) }),
  cup: entry({ variants: ["ivory"], states: [], build: () => ({ pieces: dressing.cup() }) }),
  "mantel-clock": entry({ variants: ["ten", "four"], states: [], build: (variant) => ({ pieces: dressing.mantelClock(variant === "ten" ? { hour: 10, minute: 8 } : { hour: 4, minute: 40 }) }) }),
  vase: entry({ variants: ["berries"], states: [], build: () => ({ pieces: dressing.vase(), fine: dressing.berries() }) }),
  photograph: entry({ variants: ["portrait"], states: ["face-down"], build: (_, state) => ({ pieces: dressing.photograph(state === "face-down") }) }),
  parcels: entry({ variants: ["two", "three"], states: ["fewer"], build: (variant, state) => ({ pieces: dressing.parcels((variant === "two" ? 2 : 3) - (state === "fewer" ? 1 : 0)) }) }),
  newspaper: entry({ variants: ["folded"], states: [], build: () => ({ pieces: dressing.newspaper() }) }),
  hat: entry({ variants: ["felt"], states: [], build: () => ({ pieces: dressing.hat() }) }),
  cushion: entry({ variants: ["square"], states: [], build: () => ({ pieces: dressing.scatter() }) }),
  slippers: entry({ variants: ["leather"], states: [], build: () => ({ pieces: dressing.slippers() }) }),
  chessboard: entry({ variants: ["game"], states: ["piece-gone"], build: (_, state) => ({ pieces: dressing.chessboard(state === "piece-gone") }) }),
};

export type PieceKey = keyof typeof KIT;

/** One placement's model, about its own origin. The placement's keys were checked by `placementSchema`. */
export function modelOf({ piece, variant, state, x, z }: Placement): Model {
  const { build } = KIT[piece as PieceKey] as Entry<string, string>;
  return build(variant, state, { x, z });
}

