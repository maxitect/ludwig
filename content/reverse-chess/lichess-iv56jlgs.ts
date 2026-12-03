import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-iv56jlgs",
  title: "Lichess Last Move 41",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game Iv56jlgS (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r3Q2r/pppQ1kpp/nb2n1b1/2q5/5BP1/P1N2P2/1PP4P/2KR1B1R b - - 0 21",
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
