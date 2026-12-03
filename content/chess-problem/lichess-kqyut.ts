import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kqyut",
  title: "Daily 2027-07-06",
  difficulty: 1,
  sourceNote: "Lichess puzzle KQYUt",
  daily: "2027-07-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2k5/p1p5/1p6/3pQ2p/3P4/P1n2qBP/5P1K/8 w - - 0 1",
} satisfies ContentFile;
