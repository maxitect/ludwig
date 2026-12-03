import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-c7gzk",
  title: "Daily 2027-01-14",
  difficulty: 3,
  sourceNote: "Lichess puzzle C7gZk",
  daily: "2027-01-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5b1r/8/8/1p2p3/pBpk1p2/P1N2R2/1r5P/R6K w - - 0 1",
} satisfies ContentFile;
