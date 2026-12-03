import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-d0qxq",
  title: "Daily 2027-02-25",
  difficulty: 5,
  sourceNote: "Lichess puzzle d0QxQ",
  daily: "2027-02-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5B2/7p/4Q1p1/3p1p2/b1qP2Pk/1p2PP2/2r4P/1R4K1 w - - 0 1",
} satisfies ContentFile;
