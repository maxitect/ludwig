import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-skens",
  title: "Daily 2027-08-02",
  difficulty: 3,
  sourceNote: "Lichess puzzle sKeNs",
  daily: "2027-08-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6r1/pp2r1pk/2p2pRp/3pq3/7P/P7/1PP3Q1/1K4R1 w - - 0 1",
} satisfies ContentFile;
