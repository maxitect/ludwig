import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-l0ua9",
  title: "Daily 2027-02-05",
  difficulty: 5,
  sourceNote: "Lichess puzzle L0uA9",
  daily: "2027-02-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4rr2/3R2bk/p5pp/1p6/7Q/P4P1R/1q4PP/6K1 w - - 0 1",
} satisfies ContentFile;
