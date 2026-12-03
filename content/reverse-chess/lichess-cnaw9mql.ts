import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-cnaw9mql",
  title: "Lichess Last Move 02",
  difficulty: 2,
  sourceNote:
    "Position from Lichess game cNaw9mqL (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1b1kbnr/1p2pppp/pqB5/2pp4/P4P2/4PN2/1PPP2PP/RNBQK2R b KQkq - 0 6",
  solutionPlies: [
    {
      fromFile: "b",
      fromRank: 5,
      toFile: "c",
      toRank: 6,
      uncapture: "knight",
      unpromote: false,
      special: "none",
    },
  ],
} satisfies ContentFile;
