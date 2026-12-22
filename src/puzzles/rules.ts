import type { PayloadOf, PuzzleTypeKey } from "./registry";
import { wordingFor } from "./rota/wording";

export type Rules = {
  /** The goal and the first thing to do, in one or two sentences. */
  line: string;
  /** What each mark on the board means, and any term the line uses. */
  more?: string[];
  /** How to act on screen, left off the printed page. */
  play?: string;
  /** A short row of cells drawn beside its numbers, `#` shaded and `.` empty. */
  example?: { numbers: string; cells: string; caption: string };
};

type Builders = {
  [K in PuzzleTypeKey]: (payload: PayloadOf<K>, trail?: boolean) => Rules;
};

const cipherTyping =
  "Tap a coded letter and type the real one: every copy of it fills in at once.";

/**
 * The one source of each type's rules: the solve page and the print header both read it. The nonogram and the
 * gears say what their numbers and marks mean, because a player could not work that out from the board.
 */
const RULES: Builders = {
  acrostic: () => ({
    line: "A message is hidden in this letter. The note beside the answer box says which letters or words to read; take them line by line and type the message.",
  }),
  anagram: () => ({
    line: "Rearrange all the letters into one answer, using each letter once. The sentence with them is the clue to what the answer means.",
  }),
  "book-cipher": () => ({
    line: "Each reference names a page, a line and a word in the book. Find the word, write it down, and read the message the words make together.",
  }),
  caesar: () => ({
    line: "This message is in code: every letter has moved the same number of places along the alphabet. Find the shift, then write what each letter was before it moved.",
    more: [cipherTyping],
  }),
  keyword: () => ({
    line: "This message is in code. The code alphabet starts with a hidden keyword, then lists the unused letters in order; work out which letter stands for which.",
    more: [cipherTyping],
  }),
  "pictogram-cipher": () => ({
    line: "Every stick figure stands for one letter, always the same one. A few are already filled in; work out the rest from the words they make.",
    more: ["Tap a figure and type its letter."],
  }),
  "cctv-maze": () => ({
    line: "Walk from the start to the exit without entering a camera's view. The cameras are hidden: revealing them counts as a hint.",
  }),
  "chess-problem": ({ mateIn }) => ({
    line: `Move White's pieces to checkmate Black in ${mateIn} ${mateIn === 1 ? "move" : "moves"}. Black's replies are played for you.`,
    more: ["Checkmate: Black's king is attacked and Black has no move that saves it."],
  }),
  circle9: () => ({
    line: "Circle nine of the printed numbers: one of each digit from 1 to 9, with exactly one circle in every row, every column and every 3 by 3 box.",
    more: ["This is not a Sudoku: you write no digits, and the printed numbers may repeat. The thick lines mark the boxes."],
  }),
  crossword: ({ style }) => ({
    line: "Fill the white squares with the answers to the across and down clues.",
    more: [
      "A small number in a square shows where that clue's answer starts. The number in brackets after a clue counts the letters.",
      ...(style === "cryptic"
        ? ["In a cryptic clue, one end is a plain definition of the answer and the rest builds the same word by wordplay."]
        : []),
    ],
  }),
  "detective-scene": ({ itemCount }) => ({
    line: `The street scene hides ${itemCount} titles of TV detective dramas, on signs, posters and objects. Tap where you see one, then type its title, until you have them all.`,
  }),
  fillomino: () => ({
    line: "Fill every cell with a digit. Cells with the same digit that share a side form a group, and each group has exactly as many cells as its digit: a 3 sits in a group of three.",
    more: [
      "Two groups of the same size never share a side. The printed digits are fixed, and a group may have none of them.",
    ],
  }),
  futoshiki: ({ size }) => ({
    line: `Fill every cell with a digit from 1 to ${size}, with no digit twice in any row or column.`,
    more: ["A sign between two cells points to the smaller of the two digits: in 3 > 1, the 3 is the bigger."],
  }),
  "gear-train": () => ({
    line: "Place cogs from the tray on free pegs so that the red-handled driver cog turns the target cog the way its red arrow shows.",
    more: [
      "Two cogs mesh, their teeth locking, when their rims touch; meshed cogs turn opposite ways.",
      "Cogs cannot overlap each other or a bolt, a loop with an odd number of cogs jams, and every cog you place must be needed.",
    ],
  }),
  gears: ({ maxAdjustments }) => ({
    line: "Find the killer: the one dancer who can see the victim at a moment when no other dancer can.",
    more: [
      "The black dot is the victim and each gear is a dancer. A dancer sees what its red Xs cover: when they cover the dot, a red line, the sightline, joins the two.",
      "You change two things: the crank, which turns every gear before the dance (meshed neighbours turn opposite ways), and the slider, which picks one of 8 moments of the dance, called convergences.",
      "You are there when the count under the diagram reads exactly 1. Then press Accuse and name that dancer.",
      "To think it through: at each moment every gear stands in a fixed place, so it sees only at certain crank numbers. Each crank step turns a gear one tooth, so its view repeats after as many steps as it has teeth.",
      "Try it: press + once, watch the gears turn and see who has a sightline. Look for a crank number and moment that only one dancer answers to.",
      ...(maxAdjustments > 0
        ? [
            "Where a gear starts decides which way it must face to see, so swapping the starting places of two gears (tap one, then the other) changes when they see.",
          ]
        : []),
    ],
  }),
  kakuro: () => ({
    line: "Fill each white cell with a digit from 1 to 9 so that every run adds up to its total. A run is an unbroken line of white cells, across or down.",
    more: [
      "Totals are in the black cells: the figure above the slash is for the run to its right, the one below for the run under it.",
      "No digit repeats within a run, so a total of 4 over two cells can only be 1 and 3.",
    ],
  }),
  "knights-knaves": () => ({
    line: "Each speaker is a knight, who always tells the truth, or a knave, who always lies. Use what they say to decide which each one is.",
    more: ["Everything a knave says is false."],
  }),
  "logic-grid": ({ variant }) => ({
    line: "Use the clues to work out which items belong together: each item goes with exactly one item of every other group.",
    play: `In the grid, tap a square once to rule that pair out and twice to confirm it.${variant ? " Exactly one statement is false: find that one too." : ""}`,
  }),
  "napkin-maths": () => ({
    line: "Work out the number the question asks for from the handwritten lines.",
    more: ["A letter such as P stands for a number you have to work out."],
    play: "Type your number and press Enter.",
  }),
  nonogram: () => ({
    line: "Each number beside a row or above a column is itself the whole clue: it counts a block of shaded cells in that line. There is no other clue to find.",
    more: [
      "Several numbers mean several blocks, in that order, with at least one empty cell between them. 0 means no shaded cells.",
      "Shade the right cells and they make a picture. A cross marks a cell you know is empty.",
    ],
    example: {
      numbers: "3 1",
      cells: ".###.#.",
      caption: "three shaded, a gap, then one. The gaps can be any size.",
    },
  }),
  norinori: () => ({
    line: "Shade exactly two cells in every area marked out by thick lines.",
    more: [
      "Each shaded cell shares a side with exactly one other shaded cell, making a pair called a domino. A domino may cross a thick line, but two dominoes never share a side.",
      "A dot marks a cell you know stays empty.",
    ],
  }),
  "odd-one-out": () => ({
    line: "All but one of these belong together. Find the odd one out.",
    play: "Choose it, then press Check.",
  }),
  railroad: () => ({
    line: "Lay one track from the entry light (a black disc) to the exit light (a red square). It never branches or crosses itself, and every piece of track is on it.",
    more: [
      "The number beside a row or above a column says how many cells in that line hold track. Pieces already drawn are fixed.",
      "Drag across cells to lay track, or tap a cell to cycle through the pieces, a cross (no track) and empty.",
    ],
  }),
  reflections: () => ({
    line: "Put a mirror in every dashed square so that each beam gets from one camera to the other camera with the same letter.",
    more: ["A beam turns at every mirror it meets. Tap a square to cycle a forward slash, a backslash and empty."],
  }),
  "reverse-chess": (payload) =>
    payload.mode === "last_move"
      ? {
          line: "The board shows the position just after a move. Work out that move: drag the piece that moved back to the square it came from.",
          more: ["Then say what it captured, if anything, or whether it was a promoted pawn."],
        }
      : {
          line: `Take back the last ${payload.plyCount} half-moves, newest first, by dragging pieces back to where they came from.`,
          more: [
            "A half-move is one side's turn. Every earlier position must be legal; say what each move captured, if anything.",
          ],
        },
  rota: (_, trail) => ({
    line: `The board shows the final rota. Unswap two tokens at a time, until every ${wordingFor(trail).person} is back on the intended rota.`,
    more: ["Tap or select two tokens, or drag one onto another. Press U to undo. Then name who insisted on the first swap, and press Check."],
  }),
  sightlines: () => ({
    line: "Pillars block the view. Mark every floor cell that no observer can see, the alcove included.",
  }),
  "scene-difference": () => ({
    line: "Two versions of one room, the same but for a few things. Tap what has changed.",
  }),
  "spot-difference": () => ({
    line: "The two pictures are the same but for a few changes. Tap each change, in either picture, until you have found them all.",
  }),
  "star-battle": ({ stars }) => ({
    line: `Place ${stars} ${stars === 1 ? "star" : "stars"} in every row, every column and every area marked out by thick lines.`,
    more: ["No two stars may touch, not even at a corner. A dot marks a cell that cannot hold a star."],
  }),
  sudoku: ({ regions, cages, xv }) => ({
    line: `Fill every empty cell with a digit from 1 to 9, so that every row, every column and every ${
      regions?.kind === "jigsaw" ? "shape inside thick lines" : "3 by 3 box (inside the thick lines)"
    } holds each digit once.`,
    more: [
      "The printed digits are fixed. Start where a row, column or box is nearly full: the digit it lacks goes in the gap.",
      ...(regions?.kind === "rainbow"
        ? ["Cells of one colour share a letter, and each of those nine groups also holds 1 to 9 once."]
        : []),
      ...(cages?.length
        ? ["A dashed outline is a cage: its digits add up to the small number in its corner, and none repeats inside it."]
        : []),
      ...(xv
        ? ["An X between two cells means they add up to 10, and a V means 5. Neighbours with neither never add up to 5 or 10."]
        : []),
    ],
  }),
  troix: ({ size }) => ({
    line: "Fill every cell with X, O or I.",
    more: [
      `Each row and column holds ${size / 3} of each symbol, and never three of the same symbol side by side. Printed symbols are fixed.`,
    ],
  }),
  "word-ladder": ({ startWord, endWord, rungCount }) => ({
    line: `Climb from ${startWord.toUpperCase()} to ${endWord.toUpperCase()} in ${rungCount} ${rungCount === 1 ? "rung" : "rungs"}, changing one letter at a time.`,
    more: ["Each rung, a line of the ladder, must be a real word one letter different from the rung above."],
  }),
  "word-search": () => ({
    line: "Find every listed word in the grid. Each runs in a straight line, in any direction, backwards and diagonally included.",
    play: "Drag from the word's first letter to its last.",
  }),
  "word-wheel": ({ minLength }) => ({
    line: "Make words from the nine letters; every word must use the centre letter. Finding the word that uses all nine solves the puzzle.",
    more: [`Words need at least ${minLength} letters and use each letter no more often than it appears.`],
  }),
  accusation: () => ({
    line: "Name who, how and when, using the facts in your case file, then press Accuse.",
  }),
};

/** The rules of a type for one puzzle's payload, or null for a type with none (only the test fixture). */
export function rulesFor(typeKey: string, payload: unknown, trail?: boolean): Rules | null {
  if (!Object.hasOwn(RULES, typeKey)) return null;
  const build = RULES[typeKey as PuzzleTypeKey] as (payload: unknown, trail?: boolean) => Rules;
  return build(payload, trail);
}
