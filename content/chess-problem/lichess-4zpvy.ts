import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-4zpvy",
  title: "Daily 2027-03-26",
  difficulty: 4,
  sourceNote: "Lichess puzzle 4zPVY",
  daily: "2027-03-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1bq1b1r/1p1k2pp/p1n2n2/3pQ3/8/3PP1P1/PP3P1P/RNB1KB1R w KQ - 0 1",
} satisfies ContentFile;
