import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ricdc",
  title: "Daily 2027-04-19",
  difficulty: 3,
  sourceNote: "Lichess puzzle RicdC",
  daily: "2027-04-19",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4r1k/pq1n2p1/1pp1Q3/3p2p1/2nB4/P4P2/1P3RPP/2R3K1 w - - 0 1",
} satisfies ContentFile;
