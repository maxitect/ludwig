import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-txw2s",
  title: "Daily 2027-05-02",
  difficulty: 1,
  sourceNote: "Lichess puzzle tXW2s",
  daily: "2027-05-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r3r1kb/1b2pp1n/p2p2pB/q3P3/4P1PQ/1B4N1/PpP5/R4RK1 w - - 0 1",
} satisfies ContentFile;
