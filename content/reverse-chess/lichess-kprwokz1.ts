import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-kprwokz1",
  title: "Lichess Last Move 09",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game kpRwOkz1 (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r6r/p1q2pk1/2n1pPp1/1pp1Pn1p/3p1P1P/PP1P1B2/2P2Q1R/R1B3K1 b - - 0 26",
  solutionPlies: [
    {
      fromFile: "g",
      fromRank: 5,
      toFile: "f",
      toRank: 6,
      uncapture: "bishop",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
