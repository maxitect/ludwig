import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-b2s2s",
  title: "Daily 2027-03-25",
  difficulty: 3,
  sourceNote: "Lichess puzzle b2s2s",
  daily: "2027-03-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn3rk1/p4pq1/bp1p2p1/3P1n2/4N3/5K1Q/P4PP1/5B1R w - - 0 1",
} satisfies ContentFile;
