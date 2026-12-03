import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-2na9i",
  title: "Daily 2027-09-07",
  difficulty: 4,
  sourceNote: "Lichess puzzle 2NA9i",
  daily: "2027-09-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5r2/2R5/p1np2r1/3kp3/8/P1PK3Q/2P2p2/8 w - - 0 1",
} satisfies ContentFile;
