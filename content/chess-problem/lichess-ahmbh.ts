import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ahmbh",
  title: "Daily 2026-12-24",
  difficulty: 2,
  sourceNote: "Lichess puzzle aHmBh",
  daily: "2026-12-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "4q2k/p1R1Q2p/3n1np1/4b3/8/8/PP3P1P/1K6 w - - 0 1",
} satisfies ContentFile;
