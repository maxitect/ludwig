import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-9vkkp",
  title: "Daily 2027-01-03",
  difficulty: 2,
  sourceNote: "Lichess puzzle 9VkKp",
  daily: "2027-01-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "6R1/8/8/1p2nr2/1P3k2/1P3P1p/5KP1/8 w - - 0 1",
} satisfies ContentFile;
