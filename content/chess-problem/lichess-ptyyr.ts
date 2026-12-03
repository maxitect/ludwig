import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ptyyr",
  title: "Daily 2027-10-16",
  difficulty: 3,
  sourceNote: "Lichess puzzle pTyYR",
  daily: "2027-10-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/7k/4R3/8/5pR1/1P3B2/5qPK/q7 w - - 0 1",
} satisfies ContentFile;
