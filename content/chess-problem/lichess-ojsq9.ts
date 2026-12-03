import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ojsq9",
  title: "Daily 2027-06-10",
  difficulty: 5,
  sourceNote: "Lichess puzzle ojSQ9",
  daily: "2027-06-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r3rk/p5Rn/1p3qpp/2n1pN1P/3pP3/3P1P2/PP1QBP2/1K6 w - - 0 1",
} satisfies ContentFile;
