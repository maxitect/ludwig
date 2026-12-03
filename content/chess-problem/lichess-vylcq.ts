import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vylcq",
  title: "Daily 2027-01-29",
  difficulty: 3,
  sourceNote: "Lichess puzzle VYlCQ",
  daily: "2027-01-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "7k/5rpP/2p1q1Q1/3b4/8/5PR1/p5PK/B7 w - - 0 1",
} satisfies ContentFile;
