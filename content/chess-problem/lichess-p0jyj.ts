import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-p0jyj",
  title: "Daily 2027-06-24",
  difficulty: 4,
  sourceNote: "Lichess puzzle P0jYj",
  daily: "2027-06-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2r3k/ppp1q1pp/1b3p2/4pP1Q/2B1R3/P1n4P/1PP2PP1/5RK1 w - - 0 1",
} satisfies ContentFile;
