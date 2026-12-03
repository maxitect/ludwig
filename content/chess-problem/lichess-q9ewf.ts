import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-q9ewf",
  title: "Daily 2026-12-19",
  difficulty: 2,
  sourceNote: "Lichess puzzle q9ewF",
  daily: "2026-12-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5rk1/1pR2ppp/1p2b3/7q/1Q6/5n2/r3BKP1/3R4 w - - 0 1",
} satisfies ContentFile;
