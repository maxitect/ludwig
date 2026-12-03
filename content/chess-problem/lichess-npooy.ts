import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-npooy",
  title: "Daily 2027-08-08",
  difficulty: 4,
  sourceNote: "Lichess puzzle NpOoy",
  daily: "2027-08-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/1p3pp1/4p3/1q1pn1NP/8/8/2Q2P2/6K1 w - - 0 1",
} satisfies ContentFile;
