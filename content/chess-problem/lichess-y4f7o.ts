import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-y4f7o",
  title: "Daily 2026-12-27",
  difficulty: 5,
  sourceNote: "Lichess puzzle Y4F7o",
  daily: "2026-12-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1B6/1p3p1p/p1k1q3/1b2Q3/1P1p4/P4P2/3K1P1P/8 w - - 0 1",
} satisfies ContentFile;
