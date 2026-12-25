/** Types whose solve page is wider than the default reading column, so two-up boards get room on desktop. */
export const wideSolveTypes: ReadonlySet<string> = new Set([
  "spot-difference",
  "scene-difference",
]);

/** Desktop solve layout (SPEC §4.5): board on the left, everything else in a panel on the right. */
export const panelSolveTypes: ReadonlySet<string> = new Set([
  "reverse-chess",
  "chess-problem",
  "gear-train",
  "crossword",
  "kakuro",
  "sudoku",
  "futoshiki",
  "logic-grid",
  "rota",
  "sightlines",
  "cctv-maze",
  "detective-scene",
  "knights-knaves",
  "napkin-maths",
  "acrostic",
  "word-search",
  "word-wheel",
  "word-ladder",
  "caesar",
  "keyword",
  "pictogram-cipher",
  "book-cipher",
  "fillomino",
  "troix",
  "nonogram",
  "norinori",
  "star-battle",
  "circle9",
  "railroad",
  "reflections",
  "gears",
  "accusation",
]);

/** Panel types whose left cell needs the width: the panel is 18rem instead of 24rem (the book page keeps a 56-character line at 1024px; the cipher key and the statement cards sit in the left cell). */
export const narrowPanelSolveTypes: ReadonlySet<string> = new Set([
  "book-cipher",
  "knights-knaves",
  "caesar",
  "keyword",
  "pictogram-cipher",
]);

/** Panel types whose board keeps its width while the rules are open: they open at the head of the panel, which is nearly empty, not in a column of their own. */
export const rulesInPanelTypes: ReadonlySet<string> = new Set([
  "knights-knaves",
  "caesar",
  "keyword",
  "pictogram-cipher",
  "word-ladder",
  "accusation",
]);

/** Types whose touch solve slot holds a tall pad. While the slot is empty (before hydration) it keeps this height plus its own bottom padding, so the page doesn't move up when the slot fills. The book cipher's is its slot content (13.25rem: the reference bar and three rows of keys at 3rem each, three 0.25rem gaps and 0.5rem above) plus the Check and Reset bar that appears with it (3.25rem). `e2e/book-cipher-mobile.spec.ts` fails if it drifts. The word wheel's is its pad (the action row at 2.75rem, three rows of keys at 3rem, three 0.25rem gaps and 0.5rem above); `e2e/word-wheel.spec.ts` fails if it drifts. */
export const solveSlotReserve: ReadonlyMap<string, string> = new Map([
  ["book-cipher", "16.5rem"],
  ["word-wheel", "13rem"],
]);

/** One column under the compact title bar. */
export const boardOnlySolveTypes: ReadonlySet<string> = new Set([
  "anagram",
  "odd-one-out",
]);

/** One screen while playing: Check and Reset sit in the title bar, the solver shows the chrome's notices in its own feedback line, and the site footer waits for the solve. */
export const stageSolveTypes: ReadonlySet<string> = new Set(["scene-difference"]);

/** Keep their own layout on desktop. */
export const excludedSolveTypes: ReadonlySet<string> = new Set([
  "spot-difference",
  "scene-difference",
]);

export function solveLayoutOf(typeKey: string) {
  if (panelSolveTypes.has(typeKey)) return "panel";
  if (boardOnlySolveTypes.has(typeKey)) return "board-only";
  if (stageSolveTypes.has(typeKey)) return "stage";
  return null;
}
