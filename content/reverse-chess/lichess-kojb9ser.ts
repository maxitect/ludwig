import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-kojb9ser",
  title: "Lichess Last Move 08",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game KOjB9SEr (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-10T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rn1q2k1/1bp1pPb1/p2p2p1/1p3p1p/3P1BnP/1BN5/PPP2PP1/R2QK2R b KQ - 0 13",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 6,
      toFile: "f",
      toRank: 7,
      uncapture: "rook",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
