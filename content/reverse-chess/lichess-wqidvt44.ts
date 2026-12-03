import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-wqidvt44",
  title: "Lichess Last Move 38",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game WqidVT44 (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "1r1Q1r2/2k1RNbp/1p3p1p/p4N2/4P1P1/8/PP4P1/5RK1 b - - 0 28",
  solutionPlies: [
    {
      fromFile: "d",
      fromRank: 7,
      toFile: "d",
      toRank: 8,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
