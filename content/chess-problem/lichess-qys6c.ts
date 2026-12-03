import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qys6c",
  title: "Daily 2027-05-30",
  difficulty: 4,
  sourceNote: "Lichess puzzle qys6C",
  daily: "2027-05-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4r1k/pp1n4/2p3P1/5pQ1/1q6/3p4/P2n1PP1/6K1 w - - 0 1",
} satisfies ContentFile;
