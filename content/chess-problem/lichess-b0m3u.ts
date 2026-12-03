import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-b0m3u",
  title: "Daily 2027-10-06",
  difficulty: 3,
  sourceNote: "Lichess puzzle B0M3U",
  daily: "2027-10-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn4rk/p3bp1N/1p2pp1Q/4P3/2B1q3/P7/1P5P/R4RK1 w - - 0 1",
} satisfies ContentFile;
