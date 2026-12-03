import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-nkbu3",
  title: "Daily 2026-12-13",
  difficulty: 1,
  sourceNote: "Lichess puzzle nKbu3",
  daily: "2026-12-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "8/R6p/5kp1/4p3/2B1P2P/3r2P1/5P2/4rnK1 w - - 0 1",
} satisfies ContentFile;
