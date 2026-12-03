import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-x9afx",
  title: "Daily 2027-03-23",
  difficulty: 1,
  sourceNote: "Lichess puzzle x9AFx",
  daily: "2027-03-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/6pk/5p2/3BbPp1/P1p1P1K1/1R6/8/2r5 w - - 0 1",
} satisfies ContentFile;
