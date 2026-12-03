import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-i4bnv",
  title: "Daily 2027-10-14",
  difficulty: 1,
  sourceNote: "Lichess puzzle I4BNv",
  daily: "2027-10-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r7/4Nppk/pp3b2/2p3R1/8/5K1P/PPr5/3R4 w - - 0 1",
} satisfies ContentFile;
