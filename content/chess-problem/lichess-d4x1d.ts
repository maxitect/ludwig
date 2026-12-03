import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-d4x1d",
  title: "Daily 2027-08-23",
  difficulty: 4,
  sourceNote: "Lichess puzzle d4X1d",
  daily: "2027-08-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4k2r/p3bpp1/4N3/p2n4/3P3p/q1r2P2/P1P1Q3/1K1R3R w k - 0 1",
} satisfies ContentFile;
