import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-a8vu4",
  title: "Daily 2027-03-08",
  difficulty: 1,
  sourceNote: "Lichess puzzle A8vU4",
  daily: "2027-03-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "rn1qkb1r/p1p2ppp/2b5/4N3/8/1Qn5/PP1PPPPP/R1B1KB1R w KQkq - 0 1",
} satisfies ContentFile;
