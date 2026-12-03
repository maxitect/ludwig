import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-okzyg",
  title: "Daily 2027-07-05",
  difficulty: 5,
  sourceNote: "Lichess puzzle oKZyg",
  daily: "2027-07-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4rk1/p4R2/1p2p1p1/4P2N/3p1QP1/2q5/P6P/1K6 w - - 0 1",
} satisfies ContentFile;
