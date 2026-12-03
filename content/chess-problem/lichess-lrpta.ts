import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-lrpta",
  title: "Daily 2026-12-07",
  difficulty: 5,
  sourceNote: "Lichess puzzle LRPta",
  daily: "2026-12-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2k2r2/1ppnQ3/8/8/8/3P2q1/PPP3p1/5RK1 w - - 0 1",
} satisfies ContentFile;
