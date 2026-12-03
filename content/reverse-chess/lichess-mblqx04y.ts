import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-mblqx04y",
  title: "Lichess Last Move 30",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game mbLqX04Y (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2r5/pNkn2R1/1p3p2/1P2r3/2P2N2/5P2/P4K1P/3R2b1 w - - 0 37",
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
