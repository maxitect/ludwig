import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-3m0pi",
  title: "Daily 2026-12-12",
  difficulty: 5,
  sourceNote: "Lichess puzzle 3m0Pi",
  daily: "2026-12-12",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4r1k/1p4p1/1ppp2p1/5bQ1/1q1B4/4P3/P4PPP/R4K1R w - - 0 1",
} satisfies ContentFile;
