import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-bs1c7",
  title: "Daily 2026-12-04",
  difficulty: 2,
  sourceNote: "Lichess puzzle bS1c7",
  daily: "2026-12-04",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "5r1k/pb5r/2p1pp1Q/1pPq4/1P1P4/P5R1/5PPP/4R1K1 w - - 0 1",
} satisfies ContentFile;
