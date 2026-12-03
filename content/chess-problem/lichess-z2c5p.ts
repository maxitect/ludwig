import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-z2c5p",
  title: "Daily 2027-05-22",
  difficulty: 1,
  sourceNote: "Lichess puzzle Z2c5p",
  daily: "2027-05-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r5rk/p1p5/1p2p1R1/5p2/3P4/3nPq1P/PP5K/6R1 w - - 0 1",
} satisfies ContentFile;
