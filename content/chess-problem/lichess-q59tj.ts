import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-q59tj",
  title: "Daily 2026-12-22",
  difficulty: 5,
  sourceNote: "Lichess puzzle q59tJ",
  daily: "2026-12-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r1k/3pq1pp/2b5/1pPp2P1/1P1Qp2P/4P3/1B6/2K2R2 w - - 0 1",
} satisfies ContentFile;
