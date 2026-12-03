import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vqad4",
  title: "Daily 2027-08-10",
  difficulty: 1,
  sourceNote: "Lichess puzzle vQAD4",
  daily: "2027-08-10",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1k1r4/ppp3pp/8/8/4Q3/2q2nP1/P1P2PKP/1R1r4 w - - 0 1",
} satisfies ContentFile;
