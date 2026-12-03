import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-0hbu7",
  title: "Daily 2027-05-20",
  difficulty: 4,
  sourceNote: "Lichess puzzle 0hbu7",
  daily: "2027-05-20",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rnb2r1k/pppp2pp/1q4n1/3BQ3/3P4/6P1/PPP5/RNB3KR w - - 0 1",
} satisfies ContentFile;
