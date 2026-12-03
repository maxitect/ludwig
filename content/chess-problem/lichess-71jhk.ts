import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-71jhk",
  title: "Daily 2027-11-28",
  difficulty: 1,
  sourceNote: "Lichess puzzle 71jhk",
  daily: "2027-11-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2qk2r/p4pp1/1p1p3p/2p3b1/4P2n/P2P3P/BPP1pQP1/1K1R3R w kq - 0 1",
} satisfies ContentFile;
