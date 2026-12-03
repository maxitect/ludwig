import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-mrhhc",
  title: "Daily 2026-12-23",
  difficulty: 1,
  sourceNote: "Lichess puzzle MRhHc",
  daily: "2026-12-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1r6/p2R3p/5kp1/8/5P2/1B2r1PP/PP6/2K5 w - - 0 1",
} satisfies ContentFile;
