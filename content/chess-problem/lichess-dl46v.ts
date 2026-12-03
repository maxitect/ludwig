import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dl46v",
  title: "Daily 2027-08-28",
  difficulty: 4,
  sourceNote: "Lichess puzzle dl46v",
  daily: "2027-08-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/p4Rp1/1p5p/6b1/4n3/1P5P/r1r3PK/B4R2 w - - 0 1",
} satisfies ContentFile;
