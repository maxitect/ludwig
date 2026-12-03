import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xyjaj",
  title: "Daily 2027-05-29",
  difficulty: 3,
  sourceNote: "Lichess puzzle XYJAj",
  daily: "2027-05-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "7k/5p2/p2r4/6Rp/8/1P3P1P/r7/6RK w - - 0 1",
} satisfies ContentFile;
