import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-h33e4",
  title: "Daily 2027-08-07",
  difficulty: 3,
  sourceNote: "Lichess puzzle h33E4",
  daily: "2027-08-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3q2kr/1r2n1bp/pp3np1/2p3N1/5PP1/3P3P/PPP1Q2K/R1B1R3 w - - 0 1",
} satisfies ContentFile;
