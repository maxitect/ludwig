import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-cziwf6lt",
  title: "Lichess Last Move 06",
  difficulty: 3,
  sourceNote:
    "Position from Lichess game cziWF6LT (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-10T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1bqk1nr/pp1n1ppp/2ppp3/8/3P1P2/2P1PNb1/PP4PP/RN1QKB1R w KQkq - 0 8",
  solutionPlies: [
    {
      fromFile: "h",
      fromRank: 4,
      toFile: "g",
      toRank: 3,
      uncapture: "bishop",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
