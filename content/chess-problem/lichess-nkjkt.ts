import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-nkjkt",
  title: "Daily 2027-09-26",
  difficulty: 3,
  sourceNote: "Lichess puzzle NKJKT",
  daily: "2027-09-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1R6/5p1k/7p/4B1p1/2b1p3/8/2BrnPPP/7K w - - 0 1",
} satisfies ContentFile;
