import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-cvykb",
  title: "Daily 2026-12-17",
  difficulty: 5,
  sourceNote: "Lichess puzzle CVyKb",
  daily: "2026-12-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1k1/1q4Pp/4r3/pP2B3/2Q5/P5K1/7P/2q2R2 w - - 0 1",
} satisfies ContentFile;
