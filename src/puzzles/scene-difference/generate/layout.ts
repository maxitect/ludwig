import { shuffle } from "../../_shared/generate/pipeline";
import { SIZES } from "../kit/sizes";
import { sizeOf } from "../plan";
import type { Placement, Plan } from "../schema";
import type { PieceKey } from "../kit/models";
import { type Top, topsOf } from "./pieces";

export type RoomType = Plan["room"];
type Random = () => number;

/** A placed piece with what the generator has to remember about it: what it stands on, and where to say it is. */
export type Placed = {
  placement: Placement;
  /** The index of what it stands on, for a thing on a top. */
  on?: number;
  /** The top it stands on, in the room: how far it can slide. */
  slide?: { x1: number; x2: number; z1: number; z2: number };
  where: string;
};
export type Layout = Pick<Plan, "room" | "width" | "depth" | "trim"> & { sets: Placed[] };

const BACK = -2400;
const DEPTH = 6000;
/** The foot of the walnut band that runs round the walls. */
const BAND_LOW = 1980;

const pick = <T>(random: Random, items: readonly T[]) => items[Math.floor(random() * items.length)];
const range = (random: Random, low: number, high: number, step = 10) => Math.round((low + random() * (high - low)) / step) * step;
const chance = (random: Random, share: number) => random() < share;
const wrap = (yaw: number) => ((((Math.round(yaw) + 180) % 360) + 360) % 360) - 180;

/** A layout being drawn: pieces are put into it one by one. */
class Drawing {
  readonly sets: Placed[] = [];
  private readonly used = new Map<string, number>();
  constructor(
    readonly random: Random,
    readonly room: RoomType,
    readonly width: number,
    readonly trim: Plan["trim"],
  ) {}

  /** How far case furniture stands off a wall: in front of its skirting or its dado. */
  get off() {
    return this.trim === "dado" ? 36 : 26;
  }

  put(piece: PieceKey, variant: string, [x, y, z]: readonly [number, number, number], yaw = 0, where = "", more: Partial<Placed> = {}) {
    this.used.set(piece, (this.used.get(piece) ?? 0) + 1);
    return this.sets.push({ placement: { piece, variant, state: "rest", x: Math.round(x) + 0, y, z: Math.round(z) + 0, yaw: wrap(yaw) + 0 }, where, ...more }) - 1;
  }

  /** A piece with its back to a wall: the back wall by x, or a side wall (-1 left, 1 right) by z. */
  against(piece: PieceKey, variant: string, wall: -1 | 0 | 1, along: number, { y = 0, off = this.off, where = "" } = {}) {
    return wall === 0
      ? this.put(piece, variant, [along, y, BACK + off], 0, where)
      : this.put(piece, variant, [wall * (this.width / 2 - off), y, along], -90 * wall, where);
  }

  count = (piece: PieceKey) => this.used.get(piece) ?? 0;

  /**
   * Dresses a piece's tops: things from `choices` in a drawn order, set out along each top's length with uneven gaps, a
   * thing that needs the depth never squeezed. No piece appears more often than its share of the room.
   */
  dress(on: number, choices: readonly Dressing[], fill: number, tops: readonly Top[] = topsOf(this.sets[on].placement.piece, this.sets[on].placement.variant)) {
    for (const top of tops) this.dressTop(on, top, choices, fill);
  }

  private dressTop(on: number, top: Top, choices: readonly Dressing[], fill: number) {
    const { random } = this;
    const { placement } = this.sets[on];
    const [length, depth] = [top.x2 - top.x1, top.z2 - top.z1];
    const things: { choice: Dressing; variant: string; width: number }[] = [];
    let taken = 0;
    for (const choice of shuffle(random, choices)) {
      if (this.count(choice.piece) + things.filter((thing) => thing.choice.piece === choice.piece).length >= (choice.most ?? 1)) continue;
      const variant = pick(random, choice.variants);
      const { box } = sizeOf({ ...placement, piece: choice.piece, variant });
      const width = box[3] - box[0];
      if (box[5] - box[2] > depth || taken + width + 50 > length * fill) continue;
      things.push({ choice, variant, width });
      taken += width + 50;
    }
    let spare = length - things.reduce((sum, { width }) => sum + width, 0);
    let at = top.x1;
    things.forEach(({ choice, variant, width }, i) => {
      const gap = Math.max(24, spare * (random() * (1.6 / (things.length - i + 0.6))));
      const { box } = sizeOf({ ...placement, piece: choice.piece, variant });
      at += Math.min(gap, spare);
      spare -= Math.min(gap, spare);
      const x = at - box[0];
      const room = depth - (box[5] - box[2]);
      const z = top.z1 - box[2] + room * (choice.back ? 0.1 : 0.25 + random() * 0.5);
      const askew = choice.askew ? Math.round((random() - 0.5) * 2 * choice.askew) : 0;
      this.stand(on, top, { piece: choice.piece, variant, x, z, yaw: askew });
      at += width;
    });
  }

  /** Stands a thing on a top, at a point about the piece the top belongs to. */
  stand(on: number, top: Top, { piece, variant, x, z, yaw = 0 }: { piece: PieceKey; variant: string; x: number; z: number; yaw?: number }) {
    const { placement } = this.sets[on];
    const to = turnedTo(placement);
    const [px, pz] = to(x, z);
    const [a, b] = [to(top.x1, top.z1), to(top.x2, top.z2)];
    return this.put(piece, variant, [px, placement.y + top.y, pz], placement.yaw + yaw, top.on, {
      on,
      slide: { x1: Math.min(a[0], b[0]), x2: Math.max(a[0], b[0]), z1: Math.min(a[1], b[1]), z2: Math.max(a[1], b[1]) },
    });
  }

  done(): Layout {
    return { room: this.room, width: this.width, depth: DEPTH, trim: this.trim, sets: this.sets };
  }
}

const turnedTo = ({ x, z, yaw }: Placement) => {
  const turn = (yaw * Math.PI) / 180;
  return (px: number, pz: number) => [x + px * Math.cos(turn) + pz * Math.sin(turn), z + pz * Math.cos(turn) - px * Math.sin(turn)] as const;
};

type Dressing = { piece: PieceKey; variants: readonly string[]; most?: number; askew?: number; back?: boolean };

const BOOKS: Dressing = { piece: "books", variants: ["five", "seven"], most: 2, back: true };
const PILE: Dressing = { piece: "book-pile", variants: ["three", "four"], most: 2, askew: 14 };
/** An ivory candle is lost against plaster, so a red one stands there. */
const CANDLE: Dressing = { piece: "candle", variants: ["red"], most: 2 };
const CARDS: Dressing = { piece: "cards", variants: ["three", "two"], most: 2 };
const CLOCK: Dressing = { piece: "mantel-clock", variants: ["ten", "four"], back: true };
const PHOTOGRAPH: Dressing = { piece: "photograph", variants: ["portrait"], most: 2, askew: 18 };
const VASE: Dressing = { piece: "vase", variants: ["berries"] };
const WIRELESS: Dressing = { piece: "wireless", variants: ["walnut"], back: true, askew: 5 };
const TELEPHONE: Dressing = { piece: "telephone", variants: ["dial"], askew: 14 };
const STATIONERY: Dressing = { piece: "stationery", variants: ["blotter"], askew: 6 };
const TRAY: Dressing = { piece: "tea-tray", variants: ["two-cups"], askew: 8 };
const CUP: Dressing = { piece: "cup", variants: ["ivory"], most: 2 };
const OPEN_BOOK: Dressing = { piece: "open-book", variants: ["leather"], askew: 22 };
const PARCELS: Dressing = { piece: "parcels", variants: ["two", "three"], askew: 12 };
const NEWSPAPER: Dressing = { piece: "newspaper", variants: ["folded"], askew: 26 };
const KEY: Dressing = { piece: "room-key", variants: ["red-fob"], askew: 30 };
const HAT: Dressing = { piece: "hat", variants: ["felt"] };
const BOWL: Dressing = { piece: "fruit-bowl", variants: ["stoneware"], askew: 30 };
const CHESS: Dressing = { piece: "chessboard", variants: ["game"], askew: 8 };

const PICTURES = ["hill", "firs", "squares", "lake"] as const;
const HEARTH = { brick: 1520, "brick-narrow": 1270, plaster: 1370 } as const;

/** The gap between the hearth and a side wall, filled with what fits it: a case with a dressed top and something hung over it, or a tall one. */
function alcove(d: Drawing, side: -1 | 1, inner: number, choices: readonly (readonly [PieceKey, string])[], dressing: readonly Dressing[], hung: string[]) {
  const [from, to] = [inner + 20, d.width / 2 - 20];
  const fits = choices.filter(([piece, variant]) => {
    const { box } = sizeOf({ piece, variant, state: "rest", x: 0, y: 0, z: 0, yaw: 0 });
    return box[3] - box[0] <= to - from && d.count(piece) < 1;
  });
  if (!fits.length) return;
  const [piece, variant] = pick(d.random, fits);
  const { box } = sizeOf({ piece, variant, state: "rest", x: 0, y: 0, z: 0, yaw: 0 });
  const half = (box[3] - box[0]) / 2;
  const slack = to - from - 2 * half;
  const x = side * Math.round(from + half + slack * pick(d.random, [0.35, 0.5, 0.65]));
  const on = d.against(piece, variant, 0, x);
  if (box[4] > 1300) return;
  d.dress(on, dressing, 0.78);
  hang(d, 0, x, box[4], hung);
}

/** Hangs a picture, a mirror or a dressed shelf on a wall over something `low` tall. */
function hang(d: Drawing, wall: -1 | 0 | 1, along: number, low: number, hung: string[]) {
  if (wall === 0 && low < 1000 && !d.count("wall-shelf") && chance(d.random, 0.25)) {
    const shelf = d.against("wall-shelf", pick(d.random, ["short", "medium"]), 0, along, { y: 1360, off: 25 });
    d.dress(shelf, [BOOKS, CARDS, PHOTOGRAPH, CANDLE], 0.8);
    return;
  }
  const tall = low > 1000;
  if (!tall && !d.count("mirror") && chance(d.random, 0.3)) {
    d.against("mirror", pick(d.random, ["wide", "tall"]), wall, along, { y: 1620, off: d.trim === "battens" ? 24 : 0, where: "on the wall" });
    return;
  }
  const name = hung.pop();
  if (!name) return;
  // Under the datum band, crooked or not: its frame would run into the walnut.
  const { box, states } = SIZES.picture[name];
  const under = BAND_LOW - 6 - Math.max(box[4], states!.crooked[4]);
  d.against("picture", name, wall, along, { y: tall ? Math.min(1690, under) : 1590, off: d.trim === "battens" ? 24 : 0, where: "on the wall" });
}

/** What the hearth's raised ends and its breast carry. */
function dressHearth(d: Drawing, on: number, breast: keyof typeof HEARTH, hung: string[], mantel: readonly Dressing[]) {
  const { placement } = d.sets[on];
  const to = turnedTo(placement);
  d.dress(on, breast === "plaster" ? mantel : mantel.map((thing) => (thing === CANDLE ? { ...CANDLE, variants: ["ivory"] } : thing)), 0.62);
  const ledge = HEARTH[breast] - 170;
  const near = pick(d.random, [-1, 1] as const);
  const [bx, bz] = to(near * ledge, 240);
  d.put("log-basket", "ash", [bx, 240, bz], placement.yaw + 12, "on the hearth", { on });
  if (chance(d.random, 0.55) && !d.count("parcels")) {
    const [px, pz] = to(-near * (ledge - 20), 250);
    d.put("parcels", pick(d.random, ["two", "three"]), [px, 240, pz], placement.yaw + range(d.random, -14, 14, 1), "on the hearth", { on });
  }
  const [hx, hz] = to(0, 400);
  if (breast === "plaster" && chance(d.random, 0.7)) d.put("wreath", "berries", [hx, 1970, hz], placement.yaw, "over the mantel", { on });
  else {
    const name = hung.pop();
    if (name) d.put("picture", name, [hx, 1960, hz], placement.yaw, "over the mantel", { on });
  }
}

/** Draws a footstool up before a chair, a little askew, near enough for its feet. */
function footstoolFor(d: Drawing, chair: number, cover: string, where: string) {
  const { placement } = d.sets[chair];
  const [x, z] = turnedTo(placement)(range(d.random, -120, 120), range(d.random, 720, 840));
  d.put("footstool", cover, [x, 0, z], placement.yaw + range(d.random, -18, 18, 1), where);
}

/** The yaw that faces a point from another. */
const facing = (x: number, z: number, tx: number, tz: number) => (Math.atan2(tx - x, tz - z) * 180) / Math.PI;

function seatDressing(d: Drawing, seat: number, x: number, z: number, piece: PieceKey, variant: string, yaw: number, y: number) {
  const { placement } = d.sets[seat];
  const [px, pz] = turnedTo(placement)(x, z);
  return d.put(piece, variant, [px, y, pz], placement.yaw + yaw, `on the ${placement.piece === "settee" ? "settee" : placement.piece === "bed" ? "bed" : "chair"}`, { on: seat });
}

/**
 * A parlour: the hearth in the middle of the back wall, seats drawn up round a low table on the rug before it, and the
 * window with its seat on one side wall.
 */
function parlour(random: Random): Layout {
  const d = new Drawing(random, "parlour", range(random, 5000, 5600, 100), pick(random, ["battens", "battens", "plain"]));
  const s = pick(random, [-1, 1] as const);
  const hung = shuffle(random, PICTURES) as string[];
  const breast = pick(random, ["plaster", "plaster", "brick-narrow", "brick"] as const);
  const hearth = d.against("hearth", breast, 0, 0, { off: 0 });
  const casements = pick(random, ["pair", "triple"] as const);
  const windowZ = casements === "pair" ? range(random, -1200, -900, 50) : range(random, -900, -750, 50);
  d.against("window", casements, s, windowZ, { off: 0 });
  if (chance(random, 0.75)) d.against("window-seat", casements === "pair" ? "short" : "long", s, windowZ);
  d.against("door", "plain", -s as -1 | 1, range(random, 1700, 2100, 50), { off: 0 });
  dressHearth(d, hearth, breast, hung, [CANDLE, CLOCK, CARDS, PHOTOGRAPH, BOOKS]);
  const cases = [["bookcase", "low"], ["cabinet", "two-door"], ["bookcase", "wide"], ["bookcase", "narrow"], ["tall-clock", pick(random, ["ten", "four"])]] as const;
  const tops = [VASE, WIRELESS, PILE, PHOTOGRAPH, BOOKS, CARDS, PARCELS];
  for (const side of shuffle(random, [-1, 1] as const)) alcove(d, side, HEARTH[breast], cases, tops, hung);
  const rugZ = range(random, -520, -380);
  d.put("rug", pick(random, ["large", "large-lattice"]), [range(random, -80, 80), 0, rugZ], 0, "on the floor");
  const table = pick(random, ["square", "long"] as const);
  const [tx, tz] = [range(random, -120, 120), range(random, -760, -560)];
  const low = d.put("low-table", table, [tx, 0, tz]);
  d.dress(low, table === "square" ? [CHESS, TRAY, OPEN_BOOK, NEWSPAPER] : [TRAY, OPEN_BOOK, NEWSPAPER, CUP, PILE, VASE], table === "square" ? 0.85 : 0.72);
  const cover = pick(random, ["wool", "leather"] as const);
  const settee = d.put("settee", cover, [-s * range(random, 1240, 1460), 0, Math.max(-560, tz + range(random, 20, 200))], s * 90 + range(random, -6, 6, 1));
  if (chance(random, 0.8)) seatDressing(d, settee, pick(random, [-1, 1]) * range(random, 480, 580), -95, "cushion", "square", range(random, -12, 12, 1), 448);
  if (chance(random, 0.4)) seatDressing(d, settee, range(random, -60, 60), 120, "newspaper", "folded", range(random, -30, 30, 1), 450);
  const chairKind = pick(random, ["easy-chair", "easy-chair", "barrel-chair"] as const);
  const [cx, cz] = [s * range(random, 1120, 1420), tz + range(random, 60, 480)];
  const chair = d.put(chairKind, chairKind === "barrel-chair" ? "wool" : cover === "wool" ? "leather" : "wool", [cx, 0, cz], facing(cx, cz, tx * 0.6, tz - range(random, 0, 500)));
  if (chairKind === "easy-chair" && chance(random, 0.3)) seatDressing(d, chair, 0, 90, "open-book", "leather", range(random, -20, 20, 1), 450);
  if (chance(random, 0.6)) d.put("footstool", cover, [range(random, -200, 560) * s, 0, tz + range(random, 720, 900)], range(random, -24, 24, 1), "by the rug");
  const cornerX = d.width / 2 - 380;
  d.put("floor-lamp", "square", [-s * cornerX, 0, range(random, -520, -260)]);
  if (chance(random, 0.5)) {
    const side = d.put("side-table", "square", [s * (d.width / 2 - 330), 0, range(random, 420, 700)], 0, "by the window");
    d.dress(side, [CUP, VASE, PHOTOGRAPH, PILE], 0.8);
  }
  return d.done();
}

/**
 * A hotel bedroom: the hearth in the middle of the back wall, the bed with its head on one side wall, the window with
 * its seat on the other, and a chair and a small table by the fire.
 */
function hotelBedroom(random: Random): Layout {
  const d = new Drawing(random, "hotel-bedroom", range(random, 5000, 5600, 100), pick(random, ["plain", "battens"]));
  const s = pick(random, [-1, 1] as const);
  const b = -s as -1 | 1;
  const hung = shuffle(random, PICTURES) as string[];
  const breast = pick(random, ["brick-narrow", "plaster", "plaster", "brick"] as const);
  const hearth = d.against("hearth", breast, 0, 0, { off: 0 });
  const windowZ = range(random, -1200, -950, 50);
  d.against("window", "pair", s, windowZ, { off: 0 });
  if (chance(random, 0.7)) d.against("window-seat", "short", s, windowZ);
  // Two rooms across a corridor from each other, one the other way round, have numbers of their own.
  d.against("door", b < 0 ? "seven" : "seventeen", b, range(random, 1900, 2200, 50), { off: 0 });
  dressHearth(d, hearth, breast, hung, [CANDLE, CLOCK, CARDS, PHOTOGRAPH, BOOKS]);
  const size = pick(random, ["single", "double"] as const);
  const bedZ = size === "double" ? range(random, -620, -460) : range(random, -820, -560);
  const bed = d.against("bed", size, b, bedZ);
  const half = sizeOf(d.sets[bed].placement).box[3];
  if (chance(random, 0.5)) seatDressing(d, bed, range(random, -200, 200), range(random, 1200, 1500), pick(random, ["hat", "newspaper"] as const), "", range(random, -40, 40, 1), 490);
  const table = d.against("night-table", "one-drawer", b, bedZ + half + 260);
  const [night] = topsOf("night-table", "one-drawer");
  d.stand(table, night, { piece: "small-lamp", variant: "by-wall", x: -92, z: 214 });
  const beside = pick(random, ["cup", "candle", "photograph"] as const);
  d.stand(table, night, { piece: beside, variant: "", x: 124, z: 250, yaw: range(random, -6, 6, 1) });
  if (chance(random, 0.5)) d.put("slippers", "leather", [b * (d.width / 2 - range(random, 950, 1500, 10)), 0, bedZ + half + range(random, 150, 240)], range(random, -20, 20, 1), "by the bed");
  const tops = [VASE, WIRELESS, PILE, PHOTOGRAPH, BOOKS, CARDS, STATIONERY, HAT, KEY, TELEPHONE];
  const cases = [["chest", "five-drawer"], ["cabinet", "two-door"], ["bookcase", "narrow"], ["cabinet", "two-door"], ["chest", "five-drawer"]] as const;
  for (const side of shuffle(random, [-1, 1] as const)) alcove(d, side, HEARTH[breast], cases, tops, hung);
  const rug = pick(random, ["small", "large", "small-lattice", "large-lattice"] as const);
  d.put("rug", rug, [s * range(random, 220, 420), 0, range(random, -420, -260)], 0, "on the floor");
  const [tx, tz] = [s * range(random, 120, 460), range(random, -820, -620)];
  const small = pick(random, ["low-table", "side-table"] as const);
  const low = d.put(small, "square", [tx, 0, tz]);
  d.dress(low, small === "low-table" ? [TRAY, OPEN_BOOK, NEWSPAPER, CHESS] : [CUP, PILE, VASE, PHOTOGRAPH], 0.8);
  const kind = pick(random, ["barrel-chair", "easy-chair"] as const);
  const [cx, cz] = [s * range(random, 1080, 1420), tz + range(random, 180, 520)];
  d.put(kind, kind === "barrel-chair" ? "wool" : "leather", [cx, 0, cz], facing(cx, cz, tx, tz - range(random, 0, 300)));
  if (chance(random, 0.75)) d.put("luggage", "suitcase", [s * range(random, 1750, 2150), 0, range(random, 480, 800)], range(random, -18, 18, 1), "by the window");
  return d.done();
}

/**
 * A study: the desk under the window in the middle of the back wall with books to either side, the hearth on one side
 * wall, and a reading chair turned to it.
 */
function study(random: Random): Layout {
  const d = new Drawing(random, "study", range(random, 5000, 5600, 100), pick(random, ["dado", "dado", "battens"]));
  const h = pick(random, [-1, 1] as const);
  const o = -h as -1 | 1;
  const hung = shuffle(random, PICTURES) as string[];
  const casements = pick(random, ["pair", "triple"] as const);
  d.against("window", casements, 0, 0, { off: 0 });
  const breast = pick(random, ["brick-narrow", "plaster"] as const);
  const hearthZ = range(random, -560, -260);
  const hearth = d.against("hearth", breast, h, hearthZ, { off: 0 });
  dressHearth(d, hearth, breast, hung, [CANDLE, CLOCK, CARDS, PHOTOGRAPH, BOOKS]);
  d.against("door", "plain", o, range(random, 1500, 1900, 50), { off: 0 });
  const deskX = range(random, -120, 120);
  const desk = d.against("desk", "pedestal", 0, deskX);
  const [deskTop] = topsOf("desk", "pedestal");
  const lampSide = pick(random, [-1, 1] as const);
  d.stand(desk, deskTop, { piece: "small-lamp", variant: "free", x: lampSide * 620, z: 230 });
  d.stand(desk, deskTop, { piece: "stationery", variant: "blotter", x: 0, z: 470, yaw: range(random, -5, 5, 1) });
  const other = pick(random, ["telephone", "book-pile", "vase"] as const);
  d.stand(desk, deskTop, { piece: other, variant: other === "book-pile" ? "four" : "", x: -lampSide * range(random, 520, 610), z: 250, yaw: range(random, -12, 12, 1) });
  const nearer = pick(random, ["cup", "photograph"] as const);
  d.stand(desk, deskTop, { piece: nearer, variant: "", x: lampSide * range(random, 330, 420), z: 330, yaw: range(random, -12, 12, 1) });
  d.put("slat-chair", "leather", [deskX + range(random, -60, 60), 0, BACK + range(random, 960, 1120)], 180 + range(random, -22, 22, 1), "at the desk");
  const inner = Math.max(casements === "pair" ? 740 : 1040, 860 + Math.abs(deskX));
  for (const side of [-1, 1] as const) {
    const room = d.width / 2 - 20 - inner;
    const options = (["wide", "narrow"] as const).filter((variant) => (variant === "wide" ? 1200 : 800) <= room);
    if (!options.length) continue;
    const variant = pick(random, options);
    const width = variant === "wide" ? 1200 : 800;
    d.against("bookcase", variant, 0, side * Math.round(d.width / 2 - 20 - width / 2));
    if (room - width > 560 && !d.count("tall-clock")) d.against("tall-clock", pick(random, ["ten", "four"]), 0, side * Math.round(inner + (room - width) / 2));
  }
  d.put("rug", pick(random, ["large", "large-lattice"]), [range(random, -120, 120) + o * 260, 0, range(random, -300, -120)], 0, "on the floor");
  const [cx, cz] = [o * range(random, 900, 1180), hearthZ + range(random, 60, 320)];
  const chair = d.put("easy-chair", "leather", [cx, 0, cz], facing(cx, cz, h * 1500, hearthZ - range(random, 0, 300)));
  if (chance(random, 0.4)) seatDressing(d, chair, 0, 90, pick(random, ["open-book", "newspaper"] as const), "", range(random, -20, 20, 1), 450);
  if (chance(random, 0.7)) footstoolFor(d, chair, "leather", "by the hearth");
  // At the arm nearer the front of the room.
  const [sx, sz] = turnedTo(d.sets[chair].placement)(-h * range(random, 680, 760), range(random, -420, -300));
  const side = d.put("side-table", "square", [sx, 0, sz], 0, "by the chair");
  d.dress(side, [CUP, PILE, PHOTOGRAPH, OPEN_BOOK], 0.85);
  const wallZ = range(random, -900, -500);
  const low = pick(random, [["bookcase", "low"], ["cabinet", "two-door"], ["cabinet", "three-door"]] as const);
  const cabinet = d.against(low[0], low[1], o, wallZ);
  d.dress(cabinet, [WIRELESS, VASE, PILE, PHOTOGRAPH, TRAY, PARCELS, HAT], 0.75);
  hang(d, o, wallZ, sizeOf(d.sets[cabinet].placement).box[4], hung);
  return d.done();
}

/** Where the diners' places are along each table, about its middle. */
const PLACES = { six: [-700, 0, 700], four: [-400, 400] } as const;

/**
 * A dining room: a long table laid for a meal, end on to the door of the view, high-backed chairs down both its sides, a
 * sideboard across the back wall, the hearth on one side wall and the window on the other.
 */
function diningRoom(random: Random): Layout {
  const d = new Drawing(random, "dining-room", range(random, 5200, 5800, 100), pick(random, ["dado", "battens", "plain"]));
  const h = pick(random, [-1, 1] as const);
  const o = -h as -1 | 1;
  const hung = shuffle(random, PICTURES) as string[];
  const breast = pick(random, ["brick-narrow", "plaster"] as const);
  const hearth = d.against("hearth", breast, h, range(random, -510, -360), { off: 0 });
  dressHearth(d, hearth, breast, hung, [CANDLE, CLOCK, CARDS, PHOTOGRAPH, BOOKS]);
  const casements = pick(random, ["pair", "triple"] as const);
  const windowZ = casements === "pair" ? range(random, -1300, -950, 50) : range(random, -950, -750, 50);
  d.against("window", casements, o, windowZ, { off: 0 });
  if (chance(random, 0.65)) d.against("window-seat", casements === "pair" ? "short" : "long", o, windowZ);
  d.against("door", "plain", pick(random, [-1, 1] as const), range(random, 1700, 2100, 50), { off: 0 });

  const size = pick(random, ["long", "long", "short"] as const);
  const sideboardX = o * range(random, 0, 240);
  const sideboard = d.against("sideboard", size, 0, sideboardX);
  const half = size === "long" ? 900 : 700;
  const lampSide = pick(random, [-1, 1] as const);
  const [board] = topsOf("sideboard", size);
  d.stand(sideboard, board, { piece: "small-lamp", variant: "free", x: lampSide * (half - 150), z: 290 });
  const clearOfLamp: Top = { ...board, x1: lampSide < 0 ? -half + 320 : board.x1, x2: lampSide > 0 ? half - 320 : board.x2 };
  d.dress(sideboard, [BOWL, TRAY, CANDLE, CARDS, VASE, WIRELESS, PARCELS, PHOTOGRAPH], 0.8, [clearOfLamp]);
  hang(d, 0, sideboardX, 1364, hung);
  const tops = [VASE, WIRELESS, PHOTOGRAPH, BOOKS, CARDS, PARCELS, HAT];
  // Something stands hard in the corner by the hearth, where the chimney breast would throw a bare block of shadow on the wall.
  const [corner, cornerSize] = pick(random, [["bookcase", "narrow"], ["chest", "five-drawer"]] as const);
  const cornerX = h * (d.width / 2 - 20 - (corner === "chest" ? 450 : 400));
  const cornerCase = d.against(corner, cornerSize, 0, cornerX);
  if (corner === "chest") {
    d.dress(cornerCase, tops, 0.78);
    hang(d, 0, cornerX, 1130, hung);
  }
  const cases = [["tall-clock", "ten"], ["bookcase", "narrow"], ["cabinet", "two-door"], ["chest", "five-drawer"]] as const;
  if (chance(random, 0.85)) alcove(d, o, o * sideboardX + half + 60, cases, tops, hung);

  const seats = pick(random, ["six", "six", "four"] as const);
  const [tx, tz] = [o * range(random, 60, 260), range(random, -480, -240)];
  d.put("rug", pick(random, ["large", "large-lattice"]), [tx, 0, tz + range(random, -40, 40)], 0, "on the floor");
  const table = d.put("dining-table", seats, [tx, 0, tz], 90);
  const cover = pick(random, ["leather", "wool"] as const);
  const to = turnedTo(d.sets[table].placement);
  const [middle] = topsOf("dining-table", seats);
  const laid: Top = { ...middle, z1: -500, z2: 500 };
  // The table's own +z looks to the right of the room.
  for (const side of [-1, 1] as const) {
    const named = side === h ? "on the hearth's side of the table" : "on the window's side of the table";
    for (const along of PLACES[seats]) {
      const [cx, cz] = to(along + range(random, -30, 30), side * range(random, 580, 660));
      d.put("slat-chair", cover, [cx, 0, cz], 90 + (side > 0 ? 180 : 0) + range(random, -7, 7, 1), named);
      const place = d.stand(table, laid, { piece: "place-setting", variant: "stoneware", x: along, z: side * 362, yaw: side > 0 ? 0 : 180 });
      d.sets[place].where = named;
    }
  }
  d.dress(table, [BOWL, CANDLE, VASE, TRAY, CARDS, PARCELS], 0.62);
  return d.done();
}

const GRAMMARS: Readonly<Record<RoomType, (random: Random) => Layout>> = { "hotel-bedroom": hotelBedroom, study, parlour, "dining-room": diningRoom };

/** The first variant of a piece whose caller has only one to choose from. */
const only: Partial<Record<PieceKey, string>> = {
  hat: "felt", newspaper: "folded", telephone: "dial", cup: "ivory", candle: "ivory", photograph: "portrait", vase: "berries", "open-book": "leather",
};

const CLOCKS: ReadonlySet<string> = new Set(["tall-clock", "mantel-clock"]);

/** A layout of a room type drawn from a seeded stream, every clock in it telling the same time. It may break a rule: `ruleBroken` says. */
export function drawLayout(room: RoomType, random: Random): Layout {
  const layout = GRAMMARS[room](random);
  for (const { placement } of layout.sets) placement.variant ||= only[placement.piece as PieceKey] ?? "";
  const clocks = layout.sets.filter(({ placement }) => CLOCKS.has(placement.piece));
  for (const { placement } of clocks) placement.variant = clocks[0].placement.variant;
  return layout;
}
