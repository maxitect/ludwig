import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kfosm",
  title: "Daily 2027-06-28",
  difficulty: 3,
  sourceNote: "Lichess puzzle kFosM",
  daily: "2027-06-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "k1nr4/p5p1/3bQpPp/q6b/3P4/4P3/P4P1P/1R4K1 w - - 0 1",
} satisfies ContentFile;
