import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qsi7n",
  title: "Daily 2027-11-01",
  difficulty: 4,
  sourceNote: "Lichess puzzle Qsi7N",
  daily: "2027-11-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5Q2/4p2p/p3Nnp1/1p6/6Pk/P6P/5P1K/1q1r4 w - - 0 1",
} satisfies ContentFile;
