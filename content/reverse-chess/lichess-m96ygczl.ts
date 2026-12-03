import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-m96ygczl",
  title: "Lichess Last Move 33",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game M96YGCZL (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "6k1/p1pR2pp/2B1p3/8/1P2N3/P6n/2P2r1K/6q1 w - - 0 29",
  solutionPlies: [
    {
      fromFile: "g",
      fromRank: 2,
      toFile: "g",
      toRank: 1,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
