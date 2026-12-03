import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-luein",
  title: "Daily 2026-12-29",
  difficulty: 2,
  sourceNote: "Lichess puzzle LUein",
  daily: "2026-12-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r2k1/1pq2ppp/7P/p1r5/3Q1n2/8/PPPK1PP1/4R2R w - - 0 1",
} satisfies ContentFile;
