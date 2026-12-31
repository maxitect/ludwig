import type { PayloadOf, PuzzleTypeKey } from "./registry";
import { isWheelTrain } from "./gears/wording";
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
  /** The drawing of what counts as seen. */
  sight?: "pillars" | "camera";
  /** Said after a failed check in place of the usual words, short enough for the one line a phone gives it. */
  wrong?: string;
};

/** Where the puzzle is met, for a type whose rules are worded for its story. */
type Setting = { trail?: boolean; slug?: string };

type Builders = {
  [K in PuzzleTypeKey]: (payload: PayloadOf<K>, setting: Setting) => Rules;
};

const cipherTyping =
  "Tap a coded letter and type the real one: every copy of it fills in at once.";

const WHEEL_TRAIN_RULES: Rules = {
  line: "Find the wheel that does not belong: the one that points at the dot at a moment when no other wheel does.",
  more: [
    "Each wheel points the way its red Xs run; when they point at the black dot in the middle, a red line joins the two.",
    "You change two things: the crank, which turns every wheel before the train runs (meshed neighbours turn opposite ways), and the slider, which picks one of 8 moments of the run, called convergences.",
    "You are there when the count says that exactly 1 wheel points at the dot. Only one crank number at one moment does it. Then press Name the wheel and pick that one.",
    "To think it through, stay at one moment and note the crank numbers at which each wheel points at the dot. Each step turns a wheel one tooth, so a wheel with 8 teeth that points there at 3 does so again at 11. You want a number on one wheel's list only; if there is none, try the next moment.",
  ],
  play: "First, press + and watch which red lines come and go.",
};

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
    more: ["The three numbers come in that order: 3:7:6 is page 3, line 7, the sixth word on the line."],
  }),
  caesar: () => ({
    line: "This message is in code: every letter has moved the same number of places along the alphabet. Find the shift, then write what each letter was before it moved.",
    more: ["With a shift of 1, A is written as B, B as C, and Z goes round to A."],
    play: cipherTyping,
  }),
  keyword: () => ({
    line: "This message is in code: each letter is written as a code letter, always the same one. Work out which stands for which.",
    more: [
      "The code comes from a hidden keyword. Its first letter is the code for A, its next new letter the code for B, and so on; when it runs out, the letters it does not use follow in alphabetical order.",
    ],
    play: cipherTyping,
  }),
  "pictogram-cipher": () => ({
    line: "Every stick figure stands for one letter, always the same one. A few are already filled in; work out the rest from the words they make.",
    play: "Tap a figure and type its letter.",
  }),
  "cctv-maze": () => ({
    line: "Walk from the start to the exit without entering a camera's view. The cameras are hidden: revealing them counts as a hint.",
    more: [
      "A camera sees a cell when the middle of the cell is inside its cone, edges included, and no further from the middle of the camera's cell than its range. It sees its own cell.",
      "Walls stop you, but not the camera: it sees straight through them.",
    ],
    sight: "camera",
    wrong: "Not quite: a camera sees your path.",
  }),
  "chess-problem": ({ mateIn }) => ({
    line: `Move White's pieces to checkmate Black in ${mateIn} ${mateIn === 1 ? "move" : "moves"}. Black's replies are played for you.`,
    more: ["Checkmate: Black's king is attacked and Black has no move that saves it."],
    play: "Drag a piece, or tap it and then its new square. A move the piece cannot make is refused.",
  }),
  circle9: () => ({
    line: "Circle nine of the printed numbers: one of each digit from 1 to 9, with exactly one circle in every row, every column and every 3 by 3 box.",
    more: ["This is not a Sudoku: you write no digits, and the printed numbers may repeat. The thick lines mark the boxes."],
  }),
  crossword: ({ style }) => ({
    line: "Fill the white squares with the answers to the across and down clues, one letter to a square. Where two answers cross, they share the letter.",
    more: [
      "A small number in a square shows where that clue's answer starts. The number in brackets after a clue counts the letters.",
      ...(style === "cryptic"
        ? ["A cryptic clue usually has two parts: a plain definition of the answer at one end, and wordplay that builds the same word in the rest."]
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
      "Cogs cannot overlap each other, cover a bolt or hang over the edge, a loop with an odd number of cogs jams, and every cog you place must be needed.",
    ],
  }),
  gears: ({ maxAdjustments }, { slug }) => isWheelTrain(slug) ? WHEEL_TRAIN_RULES : ({
    line: "Find the killer: the one dancer who can see the victim at a moment when no other dancer can.",
    more: [
      "The black dot is the victim. Each gear is a dancer, looking the way its red Xs point; when they point at the dot, a red line, the sightline, joins the two.",
      `You change ${maxAdjustments > 0 ? "three things: the gears' starting places (tap two gears to swap them)," : "two things:"} the crank, which turns every gear before the dance (meshed neighbours turn opposite ways), and the slider, which picks one of 8 moments of the dance, called convergences.`,
      ...(maxAdjustments > 0
        ? [
            "The right swap leaves exactly one crank number and moment at which 1 dancer sees the victim: press Accuse there and name that dancer. If you find a second, the swap was wrong, so undo it.",
            "A swap changes when those two gears see, and no others.",
          ]
        : [
            "You are there when the count says that exactly 1 dancer sees the victim. Only one crank number at one moment does it. Then press Accuse and name that dancer.",
          ]),
      "To think it through, stay at one moment and note the crank numbers at which each dancer sees. Each step turns a gear one tooth, so a gear with 8 teeth that sees at 3 sees again at 11. You want a number on one dancer's list only; if there is none, try the next moment.",
    ],
    ...(maxAdjustments === 0 && { play: "First, press + and watch which sightlines come and go." }),
  }),
  kakuro: () => ({
    line: "Fill each white cell with a digit from 1 to 9 so that every run adds up to its total. A run is an unbroken line of white cells, across or down.",
    more: [
      "Totals are in the black cells: the figure at the top right is for the run to its right, the one at the bottom left for the run below.",
      "No digit repeats within a run, so a total of 4 over two cells can only be 1 and 3.",
    ],
  }),
  "knights-knaves": () => ({
    line: "Each speaker is a knight, who always tells the truth, or a knave, who always lies. Use what they say to decide which each one is.",
    more: ["Everything a knave says is false."],
  }),
  "logic-grid": ({ variant }) => ({
    line: "Use the clues to work out which items belong together: each item goes with exactly one item of every other group.",
    // The solver heads its clues with the false statement on paper as well, where another line would not fit.
    play: `In the grid, tap a square once to rule that pair out and twice to confirm it.${variant ? " Exactly one statement is false: find that one too." : ""}`,
  }),
  "napkin-maths": () => ({
    line: "Work out the number the question asks for from the handwritten lines.",
    more: ["A letter such as P stands for a number you have to work out."],
    play: "Type your number and press Enter.",
  }),
  nonogram: () => ({
    line: "Shade cells to uncover a picture. Each number beside a row or above a column is itself the whole clue: it counts an unbroken block of shaded cells in that line. There is no other clue to find.",
    more: [
      "Several numbers mean several blocks, in that order from left to right or top to bottom, with at least one empty cell between them. 0 means no shaded cells.",
      "A cross marks a cell you know is empty.",
    ],
    play: "Tap a cell once to shade it and again to cross it.",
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
    play: "Tap a cell once to shade it and again to dot it.",
  }),
  "odd-one-out": () => ({
    line: "All but one of these belong together. Find the odd one out.",
    play: "Choose it, then press Check.",
  }),
  railroad: () => ({
    line: "Lay one track from the entry light (a black disc) to the exit light (a red square). It never branches or crosses itself, and every piece of track is on it.",
    more: [
      "The number beside a row or above a column says how many cells in that line hold track. Pieces already drawn are fixed.",
    ],
    play: "Drag across cells to lay track, or tap a cell to cycle through the pieces, a cross (no track) and empty.",
  }),
  reflections: () => ({
    line: "Put a mirror in every dashed square so that each beam gets from one camera to the other camera with the same letter.",
    more: ["A beam runs straight and turns a corner at every mirror it meets. Mirrors already drawn stay as they are."],
    play: "Tap a square to cycle a forward slash, a backslash and empty.",
  }),
  "reverse-chess": (payload) =>
    payload.mode === "last_move"
      ? {
          line: "The board shows the position just after a move. Work out that move: drag the piece that moved back to the square it came from.",
          more: [
            "Then say what it captured, if anything, and whether it was a pawn that had just promoted (reached the far side and become another piece).",
            ...(payload.wholeHistory
              ? ["Looking one move back is not enough here. Count what has been taken, and ask how each piece could have got where it stands."]
              : []),
          ],
        }
      : {
          line: `Take back the last ${payload.plyCount} half-moves, newest first, by dragging pieces back to where they came from.`,
          more: [
            "A half-move is one side's turn. Every earlier position must be legal; say what each move captured, if anything.",
            ...(payload.goalText ? ["The goal says what the position you get back to must look like."] : []),
          ],
        },
  rota: (_, { trail }) => ({
    line: `The board shows the final rota. Unswap two tokens at a time, until every ${wordingFor(trail).person} is back on the intended rota.`,
    more: [
      "Every swap has to fit the clues, and the answer uses the fewest swaps that do. Then name who insisted on the first swap.",
    ],
    play: "Tap two tokens, or drag one onto another, to unswap them. Undo takes the last one back.",
  }),
  sightlines: () => ({
    line: "Mark every floor cell that no observer can see. The dashed ring is the alcove: it is one of those cells.",
    more: [
      "An observer sees a cell when a straight line between the two cell middles cuts through no pillar, however small the clip. A line through an exact corner gets past, unless the cells on both sides of that corner are pillars.",
      "The cell's middle must also be inside their cone, edges included: their listed angle, half each side of the way they face. Dashed red lines mark the edges. Observers see their own cell and do not block each other.",
    ],
    sight: "pillars",
    wrong: "Not quite. A clip blocks, a bare corner doesn't.",
  }),
  "scene-difference": () => ({
    line: "Two versions of one room, the same but for a few things. Tap what has changed.",
  }),
  "spot-difference": () => ({
    line: "The two pictures differ in a few places. Tap each difference, in either picture, until you have found them all.",
  }),
  "star-battle": ({ stars }) => ({
    line: `Place ${stars} ${stars === 1 ? "star" : "stars"} in every row, every column and every area marked out by thick lines.`,
    more: ["No two stars may touch, not even at a corner. A dot marks a cell that cannot hold a star."],
    play: "Tap a cell once for a dot and again for a star.",
  }),
  sudoku: ({ givens, regions, cages, xv }) => ({
    line: `Fill every empty cell with a digit from 1 to 9, so that every row, every column and every ${
      regions?.kind === "jigsaw" ? "shape inside thick lines" : "3 by 3 box (inside the thick lines)"
    } holds each digit once.`,
    more: [
      ...(givens.length
        ? ["The printed digits are fixed. Start where one of these groups of nine is nearly full: a digit it lacks goes in the gap."]
        : []),
      ...(regions?.kind === "rainbow"
        ? ["Cells of one colour share a letter, and each of those nine groups also holds 1 to 9 once."]
        : []),
      ...(cages?.length
        ? ["A dashed outline is a cage: its digits add up to the small number in its corner, and none repeats inside it. Two cells that add up to 3 can only be 1 and 2."]
        : []),
      ...(xv
        ? ["An X between two cells means they add up to 10, and a V means 5. Neighbours with neither never add up to 5 or 10."]
        : []),
    ],
  }),
  troix: ({ size }) => ({
    line: "Fill every cell with X, O or I.",
    more: [
      `Each row and column holds ${size / 3} of each symbol, and never three of the same symbol next to each other along it. Printed symbols are fixed.`,
    ],
    play: "Tap a cell to cycle through X, O, I and empty.",
  }),
  "word-ladder": () => ({
    // The solver names the two words and the number of rungs right under this.
    line: "Change one letter at a time to get from the first word to the last.",
    more: ["Each rung, a line of the ladder, must be a real word, one letter different from the words above and below it. No word may appear twice."],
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
export function rulesFor(typeKey: string, payload: unknown, setting: Setting = {}): Rules | null {
  if (!Object.hasOwn(RULES, typeKey)) return null;
  const build = RULES[typeKey as PuzzleTypeKey] as (payload: unknown, setting: Setting) => Rules;
  return build(payload, setting);
}
