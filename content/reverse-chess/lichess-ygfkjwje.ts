import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-ygfkjwje",
  title: "Lichess Last Move 07",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game YGfKJWJE (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2rqkbnr/pp2pppp/2B5/2ppPb2/Q2P4/2P5/PP3PPP/RNB1K1NR b KQk - 0 7",
  solutionPlies: [
    {
      fromFile: "b",
      fromRank: 5,
      toFile: "c",
      toRank: 6,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
