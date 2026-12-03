import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wp5ne",
  title: "Daily 2027-05-01",
  difficulty: 5,
  sourceNote: "Lichess puzzle wP5NE",
  daily: "2027-05-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/pp4Rp/4R3/5p1k/1P3P2/r7/3r3P/6K1 w - - 0 1",
} satisfies ContentFile;
