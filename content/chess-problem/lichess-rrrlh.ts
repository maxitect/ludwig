import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-rrrlh",
  title: "Daily 2027-01-16",
  difficulty: 5,
  sourceNote: "Lichess puzzle rrrLh",
  daily: "2027-01-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r1k/ppprR1pp/2b5/8/2B2Pq1/1PQ3P1/PB3K1P/8 w - - 0 1",
} satisfies ContentFile;
