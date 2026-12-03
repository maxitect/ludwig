import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-bkltk",
  title: "Daily 2027-11-13",
  difficulty: 1,
  sourceNote: "Lichess puzzle BKLTK",
  daily: "2027-11-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2rq1rk1/4b1pp/p7/1p1n1p2/3Q4/1P2P3/PB3PPP/R2R2K1 w - - 0 1",
} satisfies ContentFile;
