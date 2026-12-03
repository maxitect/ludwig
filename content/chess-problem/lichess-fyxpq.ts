import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-fyxpq",
  title: "Daily 2027-04-18",
  difficulty: 2,
  sourceNote: "Lichess puzzle FyxPQ",
  daily: "2027-04-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/7p/1b4p1/1b1pB3/1Qn2PqP/p5r1/6B1/R6K w - - 0 1",
} satisfies ContentFile;
