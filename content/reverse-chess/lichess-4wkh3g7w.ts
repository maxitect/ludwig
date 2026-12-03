import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-4wkh3g7w",
  title: "Lichess Last Move 24",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game 4wKh3g7W (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r2q1b1r/4pB2/ppPk4/n3Nbpp/1B1Qn3/4P3/PP3PPP/RN3RK1 b - - 0 15",
  solutionPlies: [
    {
      fromFile: "d",
      fromRank: 5,
      toFile: "c",
      toRank: 6,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
