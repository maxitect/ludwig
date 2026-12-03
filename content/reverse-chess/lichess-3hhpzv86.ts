import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-3hhpzv86",
  title: "Lichess Last Move 16",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game 3hHpZV86 (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-31T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r2q1rk1/2p2ppp/2npbn2/1pb1p3/K3P3/8/PPPP1PPP/RNBQ2NR w - - 0 12",
  solutionPlies: [
    {
      fromFile: "a",
      fromRank: 6,
      toFile: "b",
      toRank: 5,
      uncapture: "bishop",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
