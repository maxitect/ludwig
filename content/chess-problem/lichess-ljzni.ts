import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ljzni",
  title: "Daily 2027-10-05",
  difficulty: 2,
  sourceNote: "Lichess puzzle ljzNi",
  daily: "2027-10-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3r1kb/3n4/1q2p1P1/p1p4Q/1p2P3/3P4/PPP5/1K1R1B2 w - - 0 1",
} satisfies ContentFile;
