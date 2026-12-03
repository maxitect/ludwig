import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-pdpnpe9t",
  title: "Lichess Last Move 40",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game PdpnPe9T (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2r1Qb2/1nNR1k2/1p3Pp1/pPp2p1p/5P1P/P3B3/5K2/8 b - - 0 37",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 7,
      toFile: "e",
      toRank: 8,
      unpromote: true,
      special: "none",
    },
  ],
} satisfies ContentFile;
