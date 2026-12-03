import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-htb7f",
  title: "Daily 2027-03-09",
  difficulty: 2,
  sourceNote: "Lichess puzzle hTb7F",
  daily: "2027-03-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1R6/1R2bkpp/2p3r1/3p4/3PpPqr/B3P1P1/6b1/4Q1K1 w - - 0 1",
} satisfies ContentFile;
