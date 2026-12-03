import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-cd6wv",
  title: "Daily 2027-11-11",
  difficulty: 4,
  sourceNote: "Lichess puzzle CD6wv",
  daily: "2027-11-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6R1/1p5p/p2r3k/b1pBp1q1/7P/PP4P1/5P2/6K1 w - - 0 1",
} satisfies ContentFile;
