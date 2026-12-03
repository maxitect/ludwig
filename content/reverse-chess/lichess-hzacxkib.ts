import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-hzacxkib",
  title: "Lichess Last Move 37",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game hZaCxkib (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "2k4r/1pp2N2/p2rp2p/3p4/Q2P4/2P1R3/PP1q1KPP/4q3 w - - 0 24",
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
