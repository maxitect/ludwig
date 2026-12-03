import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ydepm",
  title: "Daily 2026-12-14",
  difficulty: 2,
  sourceNote: "Lichess puzzle Ydepm",
  daily: "2026-12-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2r5/7p/6p1/5p2/8/R1r3PP/4RK2/2k5 w - - 0 1",
} satisfies ContentFile;
