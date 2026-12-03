import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dzfcg",
  title: "Daily 2027-05-23",
  difficulty: 2,
  sourceNote: "Lichess puzzle DZFCg",
  daily: "2027-05-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2rR4/2r5/6p1/4Bp2/4kP1p/1p6/1P3PK1/8 w - - 0 1",
} satisfies ContentFile;
