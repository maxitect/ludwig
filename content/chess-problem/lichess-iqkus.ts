import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-iqkus",
  title: "Daily 2027-10-31",
  difficulty: 3,
  sourceNote: "Lichess puzzle IQKUS",
  daily: "2027-10-31",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/5R2/2R3p1/2p4p/7P/2r3k1/2r3P1/6K1 w - - 0 1",
} satisfies ContentFile;
