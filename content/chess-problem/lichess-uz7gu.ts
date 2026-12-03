import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-uz7gu",
  title: "Daily 2027-02-12",
  difficulty: 2,
  sourceNote: "Lichess puzzle uz7gu",
  daily: "2027-02-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "7Q/5p2/6p1/1p3k1p/5P2/6PK/q6P/8 w - - 0 1",
} satisfies ContentFile;
