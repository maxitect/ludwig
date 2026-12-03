import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-amynn",
  title: "Daily 2026-12-09",
  difficulty: 2,
  sourceNote: "Lichess puzzle AmYnn",
  daily: "2026-12-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4rk1/4bp2/2p1P1P1/3pBp1p/1P1P3P/1PP5/p2q4/K5Q1 w - - 0 1",
} satisfies ContentFile;
