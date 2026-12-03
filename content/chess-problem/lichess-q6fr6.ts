import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-q6fr6",
  title: "Daily 2027-03-02",
  difficulty: 5,
  sourceNote: "Lichess puzzle q6fR6",
  daily: "2027-03-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5rk1/q4p1p/3Q1bp1/pBr2N2/PnP5/5P2/7P/4RR1K w - - 0 1",
} satisfies ContentFile;
