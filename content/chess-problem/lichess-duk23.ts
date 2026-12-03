import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-duk23",
  title: "Daily 2026-12-10",
  difficulty: 3,
  sourceNote: "Lichess puzzle dUK23",
  daily: "2026-12-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5Q2/p6p/2p3p1/4qn1k/Np2Nn1b/1B6/PP5P/7K w - - 0 1",
} satisfies ContentFile;
