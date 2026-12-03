import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-moucy",
  title: "Daily 2027-03-30",
  difficulty: 3,
  sourceNote: "Lichess puzzle MoUcY",
  daily: "2027-03-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r5k1/2nqb1p1/2p1b1N1/2pp2P1/1P1Pp3/1NB1P3/1K5Q/5r2 w - - 0 1",
} satisfies ContentFile;
