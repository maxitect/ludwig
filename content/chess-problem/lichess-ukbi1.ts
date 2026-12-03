import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ukbi1",
  title: "Daily 2026-12-06",
  difficulty: 4,
  sourceNote: "Lichess puzzle UkBi1",
  daily: "2026-12-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r1k/ppQ2r1p/6b1/4pN2/1P2P3/P2q3n/1B3p2/K4R2 w - - 0 1",
} satisfies ContentFile;
