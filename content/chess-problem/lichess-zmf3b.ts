import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zmf3b",
  title: "Daily 2027-04-29",
  difficulty: 3,
  sourceNote: "Lichess puzzle ZMf3B",
  daily: "2027-04-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rnb1r2k/ppp3pp/8/3B4/8/2P3q1/P1PP2P1/R1BQ2KR w - - 0 1",
} satisfies ContentFile;
