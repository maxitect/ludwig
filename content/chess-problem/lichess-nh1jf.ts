import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-nh1jf",
  title: "Daily 2026-12-31",
  difficulty: 4,
  sourceNote: "Lichess puzzle Nh1jF",
  daily: "2026-12-31",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5k2/1R6/4PP2/8/5PKP/1pr5/8/q7 w - - 0 1",
} satisfies ContentFile;
