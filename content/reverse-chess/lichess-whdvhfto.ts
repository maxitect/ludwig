import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-whdvhfto",
  title: "Lichess Last Move 31",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game wHdVhftO (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "4r1k1/1p3pP1/2p2n2/3p3P/1P6/3r1P1R/3b1K2/4b1R1 w - - 0 38",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 2,
      toFile: "e",
      toRank: 1,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
