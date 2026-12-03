import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-uonna",
  title: "Daily 2027-02-08",
  difficulty: 3,
  sourceNote: "Lichess puzzle uONNA",
  daily: "2027-02-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r2n1/pk6/1r3p2/2Q5/1P1q1B1p/5PpP/6P1/R6K w - - 0 1",
} satisfies ContentFile;
