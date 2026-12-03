import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dv1yv",
  title: "Daily 2027-05-21",
  difficulty: 5,
  sourceNote: "Lichess puzzle DV1Yv",
  daily: "2027-05-21",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r6r/1pp1R3/p4p1p/2pk2p1/P4p2/3P4/1PP2PKP/4R3 w - - 0 1",
} satisfies ContentFile;
