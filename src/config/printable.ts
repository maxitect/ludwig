/** Types whose printed page holds everything needed to solve them on paper: the grid, every clue and the rules. */
export const PRINTABLE_TYPES: ReadonlySet<string> = new Set([
  "sudoku",
  "futoshiki",
  "kakuro",
  "fillomino",
  "nonogram",
  "norinori",
  "star-battle",
  "sightlines",
  "crossword",
  "word-search",
  "word-wheel",
  "anagram",
  "acrostic",
  "logic-grid",
  "caesar",
  "keyword",
  "pictogram-cipher",
  "circle9",
  "word-ladder",
  "napkin-maths",
  "odd-one-out",
]);

/** The rules line printed under the title of a type whose solver shows no rules of its own. */
export const PRINT_RULES: Readonly<Record<string, string>> = {
  sudoku: "Fill every row, column and thick-bordered box with the digits 1 to 9, once each.",
  futoshiki:
    "Fill the grid so no digit repeats in a row or column. The arrows between cells point to the smaller digit.",
  kakuro:
    "Fill each white run with the digits 1 to 9, none repeated, so they add up to the clue above or beside the run.",
  fillomino:
    "Fill every cell with a number so that each region of joined equal numbers has exactly that many cells.",
  crossword: "Fill the grid with the answers to the across and down clues.",
  "word-search":
    "Find every listed word in the grid, in a straight line in any direction, and circle it.",
  "word-wheel":
    "Make as many words as you can from the letters, always using the centre letter. Use each letter once per word.",
  "logic-grid":
    "Use the clues to work out which items belong together. Cross out what cannot be, and mark what must be.",
};
