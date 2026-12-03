import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-udela79g",
  title: "Lichess Last Move 06",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game UdeLa79G (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r4b1r/pppkQ1p1/2nppn1p/4p3/4P3/2PP3N/PP3PPP/RNB1K2R b KQ - 0 10",
  solutionPlies: [
    {
      fromFile: "f",
      fromRank: 7,
      toFile: "e",
      toRank: 7,
      uncapture: "queen",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
