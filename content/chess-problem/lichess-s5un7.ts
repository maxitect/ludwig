import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-s5un7",
  title: "Daily 2027-06-26",
  difficulty: 1,
  sourceNote: "Lichess puzzle s5un7",
  daily: "2027-06-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/1p1r3k/5q1b/5P2/p5Q1/P1P3RP/1P2p1P1/7K w - - 0 1",
} satisfies ContentFile;
