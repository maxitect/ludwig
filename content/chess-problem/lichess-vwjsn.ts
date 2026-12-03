import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-vwjsn",
  title: "Daily 2027-10-26",
  difficulty: 3,
  sourceNote: "Lichess puzzle VWJsN",
  daily: "2027-10-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2kr4/1pp2p1p/6pP/p1Q1N1P1/PnP1P3/2q5/5P2/1K1R4 w - - 0 1",
} satisfies ContentFile;
