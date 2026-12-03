import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-uzpoi",
  title: "Daily 2027-10-30",
  difficulty: 2,
  sourceNote: "Lichess puzzle uZpOI",
  daily: "2027-10-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "7r/p1pR4/1p3kp1/4p1Np/7P/1KP1P3/PP4r1/8 w - - 0 1",
} satisfies ContentFile;
