import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-9przk",
  title: "Daily 2026-12-21",
  difficulty: 4,
  sourceNote: "Lichess puzzle 9przK",
  daily: "2026-12-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "7r/p2p1kq1/bppP1N2/8/2P3QP/3B4/P3KPP1/8 w - - 0 1",
} satisfies ContentFile;
