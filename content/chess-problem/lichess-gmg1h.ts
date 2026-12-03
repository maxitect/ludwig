import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-gmg1h",
  title: "Daily 2027-09-28",
  difficulty: 5,
  sourceNote: "Lichess puzzle GmG1h",
  daily: "2027-09-28",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/p4p1p/p3b1p1/2R1Q2N/8/7P/5PPK/qr6 w - - 0 1",
} satisfies ContentFile;
