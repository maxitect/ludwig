import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-vgw1ujkh",
  title: "Lichess Last Move 11",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game vgw1UJkH (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rnbq1b1r/1pppkpp1/4pP1p/p5B1/3P4/2N5/PPP2PPP/R2QKBNR b KQ - 0 6",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 5,
      toFile: "f",
      toRank: 6,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
