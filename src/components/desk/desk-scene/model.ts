import { type Fastening, JAM_PULLS, PULLS_TO_FREE } from "@/config/desk-fastening";
import { formatDay, stepReleaseDate, TRAIL_STEPS } from "@/config/trail";
import type { getDesk } from "@/lib/data/desk";

type DeskData = Awaited<ReturnType<typeof getDesk>>;
export type DeskInput = Pick<
  DeskData,
  "name" | "continuing" | "today" | "week" | "recommended" | "stats" | "drawers" | "trail"
>;

/** The Snowed-In Case's file as the Desk draws it: the server's counts, and the day the first clue opens. */
export type DeskTrail = NonNullable<DeskData["trail"]> & { firstClue: string };

/** One place on the Desk as the server sent it: a shut drawer carries its message and, when jammed, the card that frees it. */
export type Drawer = DeskData["drawers"][number];
export type DeskPlace = Drawer["place"];
export type OpenDrawer = Extract<Drawer, { locked: false }>;
export type ShutDrawer = Extract<Drawer, { locked: true }>;
export type CaseFile = OpenDrawer["caseFiles"][number];

/** What holds a drawer shut, or null when it is open. */
export const shutBy = (drawer: Drawer): Fastening | null => (drawer.locked ? drawer.fastening : null);

/** What a shut drawer says after `pulls` pulls: a jam's words change from the second. */
export const shutMessage = (drawer: ShutDrawer, pulls = 0) =>
  drawer.fastening === "jam" && pulls > 1 ? JAM_PULLS[pulls - 1] : drawer.message;

/** The most sheets a pile or the out-tray draws on the desk, however many it holds. */
export const MAX_SHEETS = 14;

/** A sheet in metres: A4 cut to the previews' 4:3, and thicker than paper so a short pile still reads as a pile. */
export const SHEET = { width: 0.297, depth: 0.223, thickness: 0.002 } as const;

export const PILES = [
  { key: "continue", label: "Continue" },
  { key: "today", label: "Today" },
  { key: "week", label: "This week", more: { href: "/this-week", label: "All of this week" } },
  { key: "recommended", label: "Recommended" },
] as const;

/** The keys of the hero's links that are not puzzles: the Casebook, the blank sheet on an empty desk, and the trail's file. */
export const CASEBOOK = "casebook";
export const BLANK = "blank";
export const TRAIL = "trail";

export type PileKey = (typeof PILES)[number]["key"];

export type Sheet = {
  id: string;
  href: string;
  title: string;
  typeName: string;
  difficulty: number | null;
  solved: boolean;
};

export type Pile = {
  key: PileKey;
  label: string;
  sheets: Sheet[];
  /** The page holding the rest of the pile's shelf, linked after its sheets. */
  more?: { href: string; label: string };
  /** Centre on the desk top in metres: x to the right, z towards the player, from the top's centre. */
  x: number;
  z: number;
};

export type Desk = {
  /** The player's display name, engraved on the desk's nameplate. */
  name: string;
  piles: Pile[];
  drawers: Drawer[];
  /** Sheets in the out-tray: the solved count, capped. */
  tray: number;
  solved: number;
  streak: number;
  /** The Snowed-In Case's file, while the trail's card shows. */
  trail: DeskTrail | null;
};

const COLUMN = SHEET.width / 2 + 0.022;
const ROW = { back: -0.14, middle: 0.02, front: 0.155 } as const;

/** Pile centres for one to four piles: a knolled block in the middle of the top, reading left to right, back to front. */
const SLOTS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, ROW.middle]],
  2: [
    [-COLUMN, ROW.middle],
    [COLUMN, ROW.middle],
  ],
  3: [
    [-COLUMN, ROW.back],
    [COLUMN, ROW.back],
    [0, ROW.front],
  ],
  4: [
    [-COLUMN, ROW.back],
    [COLUMN, ROW.back],
    [-COLUMN, ROW.front],
    [COLUMN, ROW.front],
  ],
};

const puzzleHref = (puzzle: { typeKey: string; slug: string }) =>
  `/puzzles/${puzzle.typeKey}/${puzzle.slug}`;

type Listed = {
  id: string;
  typeKey: string;
  slug: string;
  title: string;
  difficulty: number | null;
};

const sheetOf = (
  puzzle: Listed,
  typeName: string,
  solved: boolean,
): Sheet => ({
  id: puzzle.id,
  href: puzzleHref(puzzle),
  title: puzzle.title,
  typeName,
  difficulty: puzzle.difficulty,
  solved,
});

/** The desk's piles, one per shelf in shelf order, and where each lies. An empty shelf draws no pile. */
export function deskLayout(input: DeskInput): Desk {
  const sheets: Record<PileKey, Sheet[]> = {
    continue: input.continuing.map(({ puzzle }) =>
      sheetOf(puzzle, puzzle.type.name, false),
    ),
    today: input.today.map((puzzle) =>
      sheetOf(puzzle, puzzle.type.name, puzzle.solved),
    ),
    week: input.week.map((puzzle) =>
      sheetOf(puzzle, puzzle.day ? `${puzzle.type.name} · ${puzzle.day}` : puzzle.type.name, puzzle.solved),
    ),
    recommended: input.recommended.picks.map((pick) =>
      sheetOf(pick, pick.typeName, false),
    ),
  };
  const filled = PILES.filter(({ key }) => sheets[key].length > 0);
  const slots = SLOTS[filled.length] ?? [];
  return {
    name: input.name,
    piles: filled.map((pile, index) => ({
      ...pile,
      sheets: sheets[pile.key],
      x: slots[index][0],
      z: slots[index][1],
    })),
    drawers: input.drawers,
    tray: Math.min(input.stats.total, MAX_SHEETS),
    solved: input.stats.total,
    streak: input.stats.currentStreak,
    trail: input.trail && { ...input.trail, firstClue: formatDay(stepReleaseDate(1)) },
  };
}

/**
 * The trail file's one line of state: the first clue's day before any step is out, then how many are out, then how
 * many are solved; null once the case is closed, when the CLOSED stamp says it.
 */
export function trailLine(trail: DeskTrail) {
  if (trail.closed) return null;
  if (trail.solved > 0) return `${trail.solved} of ${TRAIL_STEPS} solved`;
  if (trail.released > 0) return `${trail.released} of ${TRAIL_STEPS} ${trail.released === 1 ? "clue is" : "clues are"} in`;
  return `First clue ${trail.firstClue}`;
}

/** The file's name in the hero's link list and the scene's description: "The Snowed-In Case, 3 of 7 solved". */
export const trailWords = (trail: DeskTrail) =>
  `The Snowed-In Case, ${(trailLine(trail) ?? "closed").replace(/^First/, "first")}`;

/** A small deterministic wobble per sheet, so a pile looks handled and server and client agree. Radians and metres. */
export function sheetJitter(pileIndex: number, sheetIndex: number) {
  const seed =
    Math.sin((pileIndex + 1) * 12.9898 + (sheetIndex + 1) * 78.233) *
    43758.5453;
  const unit = seed - Math.floor(seed);
  return {
    yaw: (unit - 0.5) * 0.07,
    dx: ((unit * 7) % 1) * 0.012 - 0.006,
    dz: ((unit * 13) % 1) * 0.008 - 0.004,
  };
}

/** Which pile is held and which sheet is at the front of each pile; a pile put down keeps its front sheet on top. */
export type Hold = { pile: number | null; fronts: number[]; sizes: number[] };

export type HoldAction =
  | { type: "pickUp"; pile: number; sheet?: number }
  | { type: "next" }
  | { type: "previous" }
  | { type: "putDown" }
  | { type: "deal"; sizes: number[] };

/** How many sheets each pile holds: what the heroes' reducers are dealt from, and dealt again from when it changes. */
export const sizesOf = (desk: Pick<Desk, "piles">) => desk.piles.map((pile) => pile.sheets.length);

export const initialHold = (desk: Pick<Desk, "piles">): Hold => ({
  pile: null,
  fronts: desk.piles.map(() => 0),
  sizes: sizesOf(desk),
});

const clamp = (value: number, size: number) =>
  Math.max(0, Math.min(size - 1, value));

/**
 * Pick up, leaf forward or back (stopping at the first and last sheet), put down, and deal again when the desk's piles
 * change. One pile is held at a time.
 */
export function holdReducer(state: Hold, action: HoldAction): Hold {
  const step = (by: number) => {
    if (state.pile === null) return state;
    const pile = state.pile;
    const front = clamp(state.fronts[pile] + by, state.sizes[pile]);
    if (front === state.fronts[pile]) return state;
    return {
      ...state,
      fronts: state.fronts.map((value, i) => (i === pile ? front : value)),
    };
  };
  switch (action.type) {
    case "pickUp": {
      if (action.pile < 0 || action.pile >= state.sizes.length) return state;
      const front =
        action.sheet === undefined
          ? state.fronts[action.pile]
          : clamp(action.sheet, state.sizes[action.pile]);
      if (state.pile === action.pile && state.fronts[action.pile] === front) {
        return state;
      }
      return {
        ...state,
        pile: action.pile,
        fronts: state.fronts.map((value, i) =>
          i === action.pile ? front : value,
        ),
      };
    }
    case "next":
      return step(1);
    case "previous":
      return step(-1);
    case "putDown":
      return state.pile === null ? state : { ...state, pile: null };
    case "deal":
      if (action.sizes.join() === state.sizes.join()) return state;
      return { pile: null, fronts: action.sizes.map(() => 0), sizes: action.sizes };
  }
}

/** Each drawer's pedestal (-1 left, 1 right) and row (0 the top); the calendar pad is not a drawer. */
export const DRAWER_OF: Partial<Record<DeskPlace, readonly [side: 1 | -1, row: number]>> = {
  "left-top": [-1, 0],
  "left-middle": [-1, 1],
  "left-bottom": [-1, 2],
  "right-top": [1, 0],
  "right-middle": [1, 1],
  "right-bottom": [1, 2],
};

export const PLACE_NAMES: Record<DeskPlace, string> = {
  "left-top": "Left top drawer",
  "left-middle": "Left middle drawer",
  "left-bottom": "Left bottom drawer",
  "right-top": "Right top drawer",
  "right-middle": "Right middle drawer",
  "right-bottom": "Right bottom drawer",
  "under-pad": "Under the calendar pad",
};

export const placeOf = (side: 1 | -1, row: number) =>
  (Object.keys(DRAWER_OF) as DeskPlace[]).find((place) => {
    const at = DRAWER_OF[place];
    return at?.[0] === side && at[1] === row;
  }) ?? null;

/**
 * Where the camera looks and what is open: the desk top, or lowered to the drawers; at most one place open (a drawer
 * slid out, or the calendar pad lifted); the shut drawer last tried, rattled once per try; the pulls given to each
 * jammed drawer, kept in the browser for as long as the Desk is open (`PULLS_TO_FREE` free its scrap); the case file
 * being read.
 */
export type Drawers = {
  view: "desk" | "drawers";
  open: DeskPlace | null;
  tried: DeskPlace | null;
  rattle: number;
  pulls: Partial<Record<DeskPlace, number>>;
  reading: string | null;
};

export type DrawersAction =
  | { type: "look"; view: Drawers["view"] }
  | { type: "press"; place: DeskPlace; shut: Fastening | null }
  | { type: "read"; slug: string }
  | { type: "back" };

export const initialDrawers: Drawers = { view: "desk", open: null, tried: null, rattle: 0, pulls: {}, reading: null };

export function drawersReducer(state: Drawers, action: DrawersAction): Drawers {
  switch (action.type) {
    case "look":
      return state.view === action.view && state.open === null && state.tried === null
        ? state
        : { ...state, view: action.view, open: null, tried: null, reading: null };
    case "press": {
      if (action.place === "under-pad") {
        return { ...state, view: "desk", open: state.open === "under-pad" ? null : "under-pad", tried: null };
      }
      if (action.shut) {
        const pulls =
          action.shut === "jam"
            ? { ...state.pulls, [action.place]: Math.min((state.pulls[action.place] ?? 0) + 1, PULLS_TO_FREE) }
            : state.pulls;
        return { ...state, view: "drawers", open: null, tried: action.place, rattle: state.rattle + 1, pulls };
      }
      return { ...state, view: "drawers", open: state.open === action.place ? null : action.place, tried: null };
    }
    case "read":
      return { ...state, reading: action.slug };
    case "back":
      if (state.reading) return { ...state, reading: null };
      if (state.open || state.tried) return { ...state, open: null, tried: null };
      return state.view === "drawers" ? { ...state, view: "desk" } : state;
  }
}
