import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-q34we",
  title: "Daily 2027-01-12",
  difficulty: 1,
  sourceNote: "Lichess puzzle q34we",
  daily: "2027-01-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/8/5pkp/4q3/6P1/1Q5K/8/8 w - - 0 1",
} satisfies ContentFile;
