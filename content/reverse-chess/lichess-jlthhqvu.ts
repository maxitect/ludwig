import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-jlthhqvu",
  title: "Lichess Last Move 13",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game JLthHQVU (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r2q1rk1/ppp2ppp/5n2/P2p4/1R1P1PbP/2N1Ppb1/1PP1K1P1/2BQ1B1R w - - 0 13",
  solutionPlies: [
    {
      fromFile: "e",
      fromRank: 4,
      toFile: "f",
      toRank: 3,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
