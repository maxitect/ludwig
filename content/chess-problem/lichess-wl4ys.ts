import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wl4ys",
  title: "Daily 2026-12-20",
  difficulty: 3,
  sourceNote: "Lichess puzzle wL4YS",
  daily: "2026-12-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r1k2/ppp1qrb1/3pp1RQ/8/4P3/7R/PPP2P1P/2K5 w - - 0 1",
} satisfies ContentFile;
