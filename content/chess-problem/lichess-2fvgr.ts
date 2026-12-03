import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-2fvgr",
  title: "Daily 2027-07-10",
  difficulty: 5,
  sourceNote: "Lichess puzzle 2fVgr",
  daily: "2027-07-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1bq1rnk/1p3p2/p1p1p1R1/4b3/2PP4/3Q3P/PPB2P2/3R2K1 w - - 0 1",
} satisfies ContentFile;
