import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-q1oltaca",
  title: "Lichess Last Move 04",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game Q1OLTaCA (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "1r1q1rk1/5ppp/p2p2b1/1p1P4/2pP1N2/2N2Pb1/PP1P2PP/R1B1K2R w KQ - 0 20",
  solutionPlies: [
    {
      fromFile: "h",
      fromRank: 4,
      toFile: "g",
      toRank: 3,
      uncapture: "queen",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
