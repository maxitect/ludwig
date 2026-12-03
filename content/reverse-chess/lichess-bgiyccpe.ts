import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-bgiyccpe",
  title: "Lichess Last Move 23",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game bgIYCCPE (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1bq2nr/pp5p/3b2Pk/4Qp2/1nBPP3/2N5/PP3PP1/R1B1K1NR b KQ - 0 14",
  solutionPlies: [
    {
      fromFile: "h",
      fromRank: 5,
      toFile: "g",
      toRank: 6,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
