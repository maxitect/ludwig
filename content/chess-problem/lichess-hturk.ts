import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-hturk",
  title: "Daily 2027-12-02",
  difficulty: 5,
  sourceNote: "Lichess puzzle HTUrK",
  daily: "2027-12-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3Q4/1p3qkp/p7/6B1/r2n1P2/8/6PK/8 w - - 0 1",
} satisfies ContentFile;
