import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-nek7jn7q",
  title: "Lichess Last Move 02",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game nek7jN7q (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rnb1kbnr/ppp2ppp/2B5/3pp3/Q7/2P1P3/PP1P1PPP/RNB1K1NR b KQkq - 0 5",
  solutionPlies: [
    {
      fromFile: "b",
      fromRank: 5,
      toFile: "c",
      toRank: 6,
      uncapture: "queen",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
