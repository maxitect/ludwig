import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-vx0mskwt",
  title: "Lichess Last Move 09",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game VX0MSKWt (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-10T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "rnbq2nr/ppp4p/3b2Pk/3BQ3/3PP3/8/PPP2PP1/RNB1K2R b KQ - 0 11",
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
