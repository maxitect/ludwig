import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-izgf3",
  title: "Daily 2026-12-28",
  difficulty: 1,
  sourceNote: "Lichess puzzle IzGF3",
  daily: "2026-12-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b2r1k/pp2Q3/5q1p/8/4B2p/6P1/P4P1P/R4RK1 w - - 0 1",
} satisfies ContentFile;
