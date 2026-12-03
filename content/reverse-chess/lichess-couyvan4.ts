import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-couyvan4",
  title: "Lichess Last Move 20",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game CoUyvaN4 (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "6k1/pp5p/2p2r2/3p3b/3P4/2PBpKp1/PP5P/8 w - - 0 32",
  solutionPlies: [
    {
      fromFile: "f",
      fromRank: 4,
      toFile: "g",
      toRank: 3,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
