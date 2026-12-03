import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ngvqz",
  title: "Daily 2027-06-17",
  difficulty: 2,
  sourceNote: "Lichess puzzle ngvQz",
  daily: "2027-06-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r5/3bbk2/5n2/q2pR3/p1p5/1p1P3r/PPP2PQ1/2K1R3 w - - 0 1",
} satisfies ContentFile;
