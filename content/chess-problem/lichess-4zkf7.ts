import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-4zkf7",
  title: "Daily 2027-09-21",
  difficulty: 3,
  sourceNote: "Lichess puzzle 4zkF7",
  daily: "2027-09-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/R6p/np5k/3pNKp1/3P4/P3p3/1r6/8 w - - 0 1",
} satisfies ContentFile;
