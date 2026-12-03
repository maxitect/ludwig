import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-1jhiyjri",
  title: "Lichess Last Move 03",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game 1JhiyJri (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r2qkbnr/1pp2Pp1/p3pp2/3p3p/1n1P4/3Q1P1B/PPP1P2P/RNB1K1NR b KQkq - 0 10",
  solutionPlies: [
    {
      fromFile: "g",
      fromRank: 6,
      toFile: "f",
      toRank: 7,
      uncapture: "bishop",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
