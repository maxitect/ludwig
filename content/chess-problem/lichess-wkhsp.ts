import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wkhsp",
  title: "Daily 2027-10-09",
  difficulty: 1,
  sourceNote: "Lichess puzzle WKHsP",
  daily: "2027-10-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5k2/pr3pr1/3p1Q2/2pPp3/2q5/4P3/5PPK/1R6 w - - 0 1",
} satisfies ContentFile;
