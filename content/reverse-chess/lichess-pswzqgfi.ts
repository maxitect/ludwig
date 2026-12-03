import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-pswzqgfi",
  title: "Lichess Last Move 26",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game pSWZQgfi (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r4q1B/1p4k1/3p2p1/4p3/1p2P3/5P2/1PP5/3QK2R b K - 0 27",
  solutionPlies: [
    {
      fromFile: "h",
      fromRank: 7,
      toFile: "h",
      toRank: 8,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
