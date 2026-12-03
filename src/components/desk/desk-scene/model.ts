import type { getDesk } from "@/lib/data/desk";

type DeskData = Awaited<ReturnType<typeof getDesk>>;
export type DeskInput = Pick<
  DeskData,
  "continuing" | "today" | "week" | "recommended" | "stats"
>;

/** The most sheets a pile or the out-tray draws on the desk, however many it holds. */
export const MAX_SHEETS = 14;

/** A sheet in metres: A4 cut to the previews' 4:3, and thicker than paper so a short pile still reads as a pile. */
export const SHEET = { width: 0.297, depth: 0.223, thickness: 0.0016 } as const;

export const PILES = [
  { key: "continue", label: "Continue" },
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "recommended", label: "Recommended" },
] as const;

/** The keys of the hero's two links that are not puzzles: the Casebook, and the blank sheet on an empty desk. */
export const CASEBOOK = "casebook";
export const BLANK = "blank";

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
  /** Centre on the desk top in metres: x to the right, z towards the player, from the top's centre. */
  x: number;
  z: number;
};

export type Desk = {
  piles: Pile[];
  /** Sheets in the out-tray: the solved count, capped. */
  tray: number;
  solved: number;
  streak: number;
};

const COLUMN = SHEET.width / 2 + 0.022;
const ROW = { back: -0.125, middle: 0.02, front: 0.15 } as const;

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
      sheetOf(puzzle, puzzle.type.name, puzzle.solved),
    ),
    recommended: input.recommended.picks.map((pick) =>
      sheetOf(pick, pick.typeName, false),
    ),
  };
  const filled = PILES.filter(({ key }) => sheets[key].length > 0);
  const slots = SLOTS[filled.length] ?? [];
  return {
    piles: filled.map(({ key, label }, index) => ({
      key,
      label,
      sheets: sheets[key],
      x: slots[index][0],
      z: slots[index][1],
    })),
    tray: Math.min(input.stats.total, MAX_SHEETS),
    solved: input.stats.total,
    streak: input.stats.currentStreak,
  };
}

/** A small deterministic wobble per sheet, so a pile looks handled and server and client agree. Radians and metres. */
export function sheetJitter(pileIndex: number, sheetIndex: number) {
  const seed =
    Math.sin((pileIndex + 1) * 12.9898 + (sheetIndex + 1) * 78.233) *
    43758.5453;
  const unit = seed - Math.floor(seed);
  return {
    yaw: (unit - 0.5) * 0.05,
    dx: ((unit * 7) % 1) * 0.008 - 0.004,
    dz: ((unit * 13) % 1) * 0.006 - 0.003,
  };
}

/** Which pile is held and which sheet is at the front of each pile; a pile put down keeps its front sheet on top. */
export type Hold = { pile: number | null; fronts: number[]; sizes: number[] };

export type HoldAction =
  | { type: "pickUp"; pile: number; sheet?: number }
  | { type: "next" }
  | { type: "previous" }
  | { type: "putDown" };

export const initialHold = (desk: Pick<Desk, "piles">): Hold => ({
  pile: null,
  fronts: desk.piles.map(() => 0),
  sizes: desk.piles.map((pile) => pile.sheets.length),
});

const clamp = (value: number, size: number) =>
  Math.max(0, Math.min(size - 1, value));

/** Pick up, leaf forward or back (stopping at the first and last sheet), and put down. One pile is held at a time. */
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
  }
}
