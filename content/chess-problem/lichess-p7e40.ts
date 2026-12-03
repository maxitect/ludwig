import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-p7e40",
  title: "Daily 2026-12-11",
  difficulty: 4,
  sourceNote: "Lichess puzzle P7E40",
  daily: "2026-12-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3k4/2R3N1/3K4/1pp5/2P3P1/8/P7/1q6 w - - 0 1",
} satisfies ContentFile;
