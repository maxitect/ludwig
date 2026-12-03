import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-manm4jxj",
  title: "Lichess Last Move 17",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game MAnm4jxJ (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r5k1/1p3ppp/2p3b1/2q5/2P5/KpP2Q1P/P5P1/1N3R2 w - - 0 25",
  solutionPlies: [
    {
      fromFile: "a",
      fromRank: 4,
      toFile: "b",
      toRank: 3,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
