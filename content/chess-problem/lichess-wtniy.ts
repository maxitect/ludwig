import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wtniy",
  title: "Daily 2027-07-16",
  difficulty: 1,
  sourceNote: "Lichess puzzle wTnIy",
  daily: "2027-07-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r6k/p2RR2p/1p4p1/2p2n2/2B5/PP3r2/2P2P1P/6K1 w - - 0 1",
} satisfies ContentFile;
