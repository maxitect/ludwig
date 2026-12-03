import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-qcaer",
  title: "Daily 2027-01-05",
  difficulty: 4,
  sourceNote: "Lichess puzzle QcaeR",
  daily: "2027-01-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "kr5r/ppp1n3/5p1p/1RN1p3/3nP1pN/QR1Pq1P1/PP2P2P/5K2 w - - 0 1",
} satisfies ContentFile;
