import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zupcp",
  title: "Daily 2027-02-03",
  difficulty: 3,
  sourceNote: "Lichess puzzle zupcp",
  daily: "2027-02-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5rrk/p1R1R1p1/3Q3p/2p5/7P/8/Pq3PP1/6K1 w - - 0 1",
} satisfies ContentFile;
