import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-whapy",
  title: "Daily 2026-12-16",
  difficulty: 4,
  sourceNote: "Lichess puzzle WHAPY",
  daily: "2026-12-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b2rk1/4b1pp/p1p1p3/3pN2Q/7q/3B4/PPP3PP/R3R2K w - - 0 1",
} satisfies ContentFile;
