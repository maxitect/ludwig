import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jw8bm",
  title: "Daily 2027-10-03",
  difficulty: 5,
  sourceNote: "Lichess puzzle JW8bM",
  daily: "2027-10-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r1k/ppp1b1p1/7p/4Br2/8/3qP1PQ/PP4KP/2R2R2 w - - 0 1",
} satisfies ContentFile;
