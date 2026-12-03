import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ydqzh",
  title: "Daily 2027-03-10",
  difficulty: 3,
  sourceNote: "Lichess puzzle YdQZh",
  daily: "2027-03-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/4r2B/6R1/pp5k/5K2/7P/b5P1/8 w - - 0 1",
} satisfies ContentFile;
