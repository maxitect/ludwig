import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-csdbt",
  title: "Daily 2027-11-26",
  difficulty: 4,
  sourceNote: "Lichess puzzle CsdbT",
  daily: "2027-11-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3r2k1/p1p1bppp/1p2p1P1/1q6/7P/2Br1Q2/PP3P2/3R1K2 w - - 0 1",
} satisfies ContentFile;
