import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-3ihyn",
  title: "Daily 2027-03-13",
  difficulty: 1,
  sourceNote: "Lichess puzzle 3iHyN",
  daily: "2027-03-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "3r4/pp5p/4R3/6k1/6P1/P2r2PK/1b6/5R2 w - - 0 1",
} satisfies ContentFile;
