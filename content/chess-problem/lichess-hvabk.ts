import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hvabk",
  title: "Daily 2027-05-14",
  difficulty: 3,
  sourceNote: "Lichess puzzle HVaBk",
  daily: "2027-05-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5Q2/pp4b1/6pk/6np/2B4P/N1P3Pb/PP3P1K/3rr3 w - - 0 1",
} satisfies ContentFile;
