import { describe, expect, it } from "vitest";
import {
  deskLayout,
  holdReducer,
  initialHold,
  MAX_SHEETS,
  sheetJitter,
  trailLine,
  trailWords,
  type DeskInput,
  type Hold,
} from "./model";

const puzzle = (n: number, typeKey = "sudoku") => ({
  id: `p${n}`,
  typeKey,
  slug: `puzzle-${n}`,
  title: `Puzzle ${n}`,
  difficulty: n % 5,
});

const input = (overrides: Partial<DeskInput> = {}): DeskInput => ({
  name: "Ada Lovelace",
  continuing: [
    {
      lastSavedAt: new Date("2026-12-02T10:00:00Z"),
      puzzle: { ...puzzle(1, "crossword"), type: { name: "Crossword" } },
    },
    {
      lastSavedAt: new Date("2026-12-01T10:00:00Z"),
      puzzle: { ...puzzle(2), type: { name: "Sudoku" } },
    },
  ],
  today: [{ ...puzzle(3), type: { name: "Sudoku" }, solved: true }],
  drawers: [],
  week: [{ ...puzzle(4, "gears"), type: { name: "Gears" }, solved: false, day: null }],
  recommended: {
    coldStart: false,
    picks: [
      {
        ...puzzle(5, "kakuro"),
        typeName: "Kakuro",
        categoryKey: "numbers",
        categoryName: "Numbers",
        reason: "Because you like numbers",
        score: 1,
      },
    ],
  },
  stats: { total: 3, currentStreak: 2 },
  trail: null,
  ...overrides,
});

describe("deskLayout", () => {
  it("makes one pile per shelf, in shelf order, with a sheet per puzzle", () => {
    const desk = deskLayout(input());
    expect(desk.piles.map((pile) => pile.label)).toEqual([
      "Continue",
      "Today",
      "This week",
      "Recommended",
    ]);
    expect(desk.piles[0].sheets).toEqual([
      {
        id: "p1",
        href: "/puzzles/crossword/puzzle-1",
        title: "Puzzle 1",
        typeName: "Crossword",
        difficulty: 1,
        solved: false,
      },
      {
        id: "p2",
        href: "/puzzles/sudoku/puzzle-2",
        title: "Puzzle 2",
        typeName: "Sudoku",
        difficulty: 2,
        solved: false,
      },
    ]);
    expect(desk.piles[1].sheets[0].solved).toBe(true);
    expect(desk.piles[3].sheets[0].typeName).toBe("Kakuro");
  });

  it("lays four piles out as a symmetrical block, reading left to right then back to front", () => {
    const [a, b, c, d] = deskLayout(input()).piles;
    expect(a.x).toBeCloseTo(-b.x);
    expect(a.z).toBe(b.z);
    expect(c.x).toBe(a.x);
    expect(d.x).toBe(b.x);
    expect(c.z).toBeGreaterThan(a.z);
  });

  it("draws no pile for an empty shelf and re-centres the rest", () => {
    const desk = deskLayout(input({ continuing: [], week: [] }));
    expect(desk.piles.map((pile) => pile.key)).toEqual(["today", "recommended"]);
    expect(desk.piles[0].x).toBeCloseTo(-desk.piles[1].x);
    expect(deskLayout(input({ today: [], week: [], continuing: [] })).piles[0].x).toBe(0);
  });

  it("has no piles when every shelf is empty", () => {
    const desk = deskLayout(
      input({ continuing: [], today: [], week: [], recommended: { coldStart: true, picks: [] } }),
    );
    expect(desk.piles).toEqual([]);
  });

  it("fills the out-tray with the solved count, capped, and carries the streak", () => {
    expect(deskLayout(input()).tray).toBe(3);
    expect(deskLayout(input()).streak).toBe(2);
    const busy = deskLayout(
      input({ stats: { total: 400, currentStreak: 0 } }),
    );
    expect(busy.tray).toBe(MAX_SHEETS);
    expect(busy.solved).toBe(400);
  });
});

describe("sheetJitter", () => {
  it("is stable and small", () => {
    expect(sheetJitter(1, 3)).toEqual(sheetJitter(1, 3));
    expect(sheetJitter(1, 3)).not.toEqual(sheetJitter(2, 3));
    for (let sheet = 0; sheet < MAX_SHEETS; sheet++) {
      const { yaw, dx, dz } = sheetJitter(0, sheet);
      expect(Math.abs(yaw)).toBeLessThanOrEqual(0.035);
      expect(Math.abs(dx)).toBeLessThanOrEqual(0.006);
      expect(Math.abs(dz)).toBeLessThanOrEqual(0.004);
    }
  });
});

describe("holdReducer", () => {
  const start: Hold = initialHold({
    piles: [{ sheets: [1, 2, 3] }, { sheets: [1, 2] }].map((pile, i) => ({
      key: "continue",
      label: `Pile ${i}`,
      x: 0,
      z: 0,
      sheets: pile.sheets.map((n) => ({
        id: `${i}-${n}`,
        href: "/",
        title: "",
        typeName: "",
        difficulty: null,
        solved: false,
      })),
    })),
  });

  it("picks a pile up at its front sheet, or at the sheet asked for", () => {
    expect(holdReducer(start, { type: "pickUp", pile: 1 })).toMatchObject({ pile: 1, fronts: [0, 0] });
    expect(holdReducer(start, { type: "pickUp", pile: 0, sheet: 2 })).toMatchObject({ pile: 0, fronts: [2, 0] });
  });

  it("leafs forward and back and stops at the ends without wrapping", () => {
    let state = holdReducer(start, { type: "pickUp", pile: 0 });
    state = holdReducer(state, { type: "previous" });
    expect(state.fronts[0]).toBe(0);
    state = holdReducer(state, { type: "next" });
    state = holdReducer(state, { type: "next" });
    expect(state.fronts[0]).toBe(2);
    const last = holdReducer(state, { type: "next" });
    expect(last).toBe(state);
    expect(holdReducer(state, { type: "previous" }).fronts[0]).toBe(1);
  });

  it("puts the pile down with its front sheet kept on top, and picks it up there again", () => {
    let state = holdReducer(start, { type: "pickUp", pile: 0, sheet: 1 });
    state = holdReducer(state, { type: "putDown" });
    expect(state).toMatchObject({ pile: null, fronts: [1, 0] });
    expect(holdReducer(state, { type: "pickUp", pile: 0 }).fronts[0]).toBe(1);
  });

  it("holds one pile at a time and ignores sifting with nothing held", () => {
    let state = holdReducer(start, { type: "pickUp", pile: 0 });
    state = holdReducer(state, { type: "pickUp", pile: 1 });
    expect(state.pile).toBe(1);
    expect(holdReducer(start, { type: "next" })).toBe(start);
    expect(holdReducer(start, { type: "putDown" })).toBe(start);
    expect(holdReducer(start, { type: "pickUp", pile: 5 })).toBe(start);
  });

  /** T307: the hero keeps its state while the server re-reads the desk, and a "Continue" pile of one takes the first place. */
  it("never puts a sheet at the front that its pile lacks after the desk's piles change under it", () => {
    const leafed = holdReducer(start, { type: "pickUp", pile: 0, sheet: 2 });
    const dealt = holdReducer(leafed, { type: "deal", sizes: [1, 3, 2] });
    expect(dealt).toEqual({ pile: null, fronts: [0, 0, 0], sizes: [1, 3, 2] });
    const held = holdReducer(dealt, { type: "pickUp", pile: 0 });
    expect(holdReducer(held, { type: "next" })).toBe(held);
    expect(holdReducer(dealt, { type: "pickUp", pile: 2 }).pile).toBe(2);
    expect(holdReducer(leafed, { type: "deal", sizes: [3, 2] })).toBe(leafed);
  });
});

describe("the trail's file", () => {
  const trail = (released: number, solved: number, closed = false) => ({ released, solved, closed, firstClue: "20 December" });

  it("carries the server's counts and the first clue's day", () => {
    expect(deskLayout(input()).trail).toBeNull();
    expect(deskLayout(input({ trail: { released: 0, solved: 0, closed: false } })).trail).toEqual({
      released: 0,
      solved: 0,
      closed: false,
      firstClue: "20 December",
    });
  });

  it("says the state in one line, and nothing once closed", () => {
    expect(trailLine(trail(0, 0))).toBe("First clue 20 December");
    expect(trailLine(trail(1, 0))).toBe("1 of 7 clue is in");
    expect(trailLine(trail(3, 0))).toBe("3 of 7 clues are in");
    expect(trailLine(trail(5, 3))).toBe("3 of 7 solved");
    expect(trailLine(trail(7, 7, true))).toBeNull();
  });

  it("names the file in the link list", () => {
    expect(trailWords(trail(0, 0))).toBe("The Snowed-In Case, first clue 20 December");
    expect(trailWords(trail(5, 3))).toBe("The Snowed-In Case, 3 of 7 solved");
    expect(trailWords(trail(7, 7, true))).toBe("The Snowed-In Case, closed");
  });
});
