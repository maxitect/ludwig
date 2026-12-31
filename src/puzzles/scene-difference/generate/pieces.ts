import type { PieceKey } from "../kit/models";
import { boxOf } from "../plan";
import type { Placement } from "../schema";

/** What the generator knows of a piece beyond its size: its name in a note, and which differences it can take. */
export type Trait = {
  name: string;
  /** Can be taken away or brought in: small enough to miss, and nothing else stands on it. */
  loose?: boolean;
  /** Can be slid along what it stands on. */
  slides?: boolean;
  /** Can be turned where it stands, and looks different for it. */
  turns?: boolean;
  /** What each state looks like, said of the piece: "{the} candle{where} ...". */
  states?: Readonly<Record<string, string>>;
};

/**
 * Never changed, so not here: the lamps, the fire, the window, the shell, the large furniture the room is planned round,
 * and the room key, which is too small to show from the opening view.
 */
export const TRAITS: Partial<Record<PieceKey, Trait>> = {
  bookcase: { name: "bookcase", states: { gap: "has a gap in it: three of the five matching volumes are gone" } },
  chest: { name: "chest of drawers", states: { "drawer-open": "has a drawer standing open" } },
  desk: { name: "desk", states: { "drawer-open": "has a drawer standing open" } },
  bed: { name: "coverlet", states: { "turned-back": "has been turned back at the corner" } },
  sideboard: { name: "sideboard", states: { "drawer-open": "has a drawer standing open", "plate-gone": "is a plate short on its ledge" } },
  "place-setting": { name: "place", loose: true, states: { "no-goblet": "has lost its goblet", "no-napkin": "has lost its napkin" } },
  "fruit-bowl": { name: "bowl of fruit", loose: true, slides: true, states: { fewer: "has lost the fruit from its top" } },
  "side-table": { name: "side table", loose: true, slides: true },
  "barrel-chair": { name: "barrel chair", slides: true, turns: true },
  "easy-chair": { name: "easy chair", slides: true, turns: true },
  "slat-chair": { name: "high-backed chair", slides: true, turns: true },
  footstool: { name: "footstool", loose: true, slides: true, turns: true },
  luggage: { name: "suitcase on its rack", loose: true, slides: true, turns: true },
  rug: { name: "rug", states: { "corner-turned": "has had a corner turned over" } },
  picture: { name: "picture", loose: true, states: { crooked: "hangs crooked" } },
  mirror: { name: "mirror", loose: true },
  wreath: { name: "wreath", loose: true },
  "log-basket": { name: "log basket", loose: true },
  books: { name: "row of books", loose: true, slides: true, states: { fewer: "is shorter: some of its books are gone" } },
  "book-pile": { name: "pile of books", loose: true, slides: true, turns: true, states: { fewer: "has lost its top two books" } },
  "open-book": { name: "open book", loose: true, slides: true, turns: true },
  candle: { name: "candle", loose: true, slides: true, states: { burnt: "has burnt down by half" } },
  cards: { name: "row of Christmas cards", loose: true, slides: true, states: { fewer: "is one card short" } },
  wireless: { name: "wireless", loose: true, slides: true, turns: true },
  stationery: { name: "blotter", loose: true, slides: true },
  telephone: { name: "telephone", loose: true, slides: true, turns: true },
  "tea-tray": { name: "tea tray", loose: true, slides: true, turns: true, states: { "one-cup": "has lost a cup" } },
  cup: { name: "cup and saucer", loose: true, slides: true },
  "mantel-clock": { name: "clock", loose: true, slides: true, turns: true },
  vase: { name: "vase of berries", loose: true, slides: true },
  photograph: { name: "photograph", loose: true, slides: true, turns: true, states: { "face-down": "lies on its face" } },
  parcels: { name: "pile of parcels", loose: true, slides: true, turns: true, states: { fewer: "has lost its top parcel" } },
  newspaper: { name: "newspaper", loose: true, slides: true, turns: true },
  hat: { name: "hat", loose: true, slides: true },
  cushion: { name: "cushion", loose: true, slides: true },
  slippers: { name: "pair of slippers", loose: true, slides: true, turns: true },
  chessboard: { name: "chessboard", loose: true, states: { "piece-gone": "is missing its white queen" } },
};

/** A top that takes things, about the piece's own origin: x1, z1, x2, z2 and its height. `on` names it in a note. */
export type Top = { x1: number; z1: number; x2: number; z2: number; y: number; on: string };

const top = (x1: number, z1: number, x2: number, z2: number, y: number, on: string): Top => ({ x1, z1, x2, z2, y, on });

/** The tops each variant offers. A bed takes something flat; the mantel is the strip of the shelf in front of the breast. */
export function topsOf(piece: string, variant: string): Top[] {
  switch (`${piece}/${variant}`) {
    case "hearth/brick": return [top(-1180, 412, 1180, 566, 1310, "on the mantel")];
    case "hearth/brick-narrow": return [top(-930, 412, 930, 566, 1310, "on the mantel")];
    case "hearth/plaster": return [top(-1030, 412, 1030, 566, 1310, "on the mantel")];
    case "wall-shelf/short": return [top(-430, 14, 430, 208, 50, "on the wall shelf")];
    case "wall-shelf/medium": return [top(-580, 14, 580, 208, 50, "on the wall shelf")];
    case "bookcase/low": return [top(-630, 20, 630, 310, 900, "on the bookcase")];
    case "cabinet/two-door": return [top(-520, 20, 520, 390, 750, "on the cabinet")];
    case "cabinet/three-door": return [top(-770, 20, 770, 390, 750, "on the cabinet")];
    case "chest/five-drawer": return [top(-420, 20, 420, 420, 1130, "on the chest of drawers")];
    case "desk/pedestal": return [top(-770, 60, 770, 690, 750, "on the desk")];
    case "sideboard/long": return [top(-880, 120, 880, 440, 900, "on the sideboard")];
    case "sideboard/short": return [top(-680, 120, 680, 440, 900, "on the sideboard")];
    // The strip down the middle that the diners' places leave free.
    case "dining-table/six": return [top(-960, -160, 960, 160, 750, "on the dining table")];
    case "dining-table/four": return [top(-680, -160, 680, 160, 750, "on the dining table")];
    case "night-table/one-drawer": return [top(-200, 20, 200, 380, 500, "by the bed")];
    case "low-table/long": return [top(-570, -200, 570, 200, 360, "on the low table")];
    case "low-table/square": return [top(-350, -280, 350, 280, 360, "on the low table")];
    case "side-table/square": return [top(-220, -220, 220, 220, 560, "on the side table")];
    default: return [];
  }
}

/**
 * Whether two placed things are a high-backed chair and the dining table it is drawn up to: its seat goes under the top, so
 * their boxes may meet, and that of a place laid there, as long as the chair's middle, and so its back, is outside the table.
 */
export function tucked(a: Placement, b: Placement) {
  const [chair, table] = a.piece === "slat-chair" ? [a, b] : [b, a];
  if (chair.piece !== "slat-chair") return false;
  if (table.piece === "place-setting") return true;
  if (table.piece !== "dining-table") return false;
  const { min, max } = boxOf(table);
  return chair.x < min.x - 60 || chair.x > max.x + 60 || chair.z < min.z - 60 || chair.z > max.z + 60;
}
