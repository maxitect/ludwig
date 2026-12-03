import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vkowv",
  title: "Daily 2027-02-22",
  difficulty: 2,
  sourceNote: "Lichess puzzle VkoWv",
  daily: "2027-02-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/2q4k/6pp/p6r/3Q4/2B4P/P1K5/8 w - - 0 1",
} satisfies ContentFile;
