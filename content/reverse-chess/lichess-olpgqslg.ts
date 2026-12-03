import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "lichess-olpgqslg",
  title: "Lichess Last Move 25",
  difficulty: 4,
  sourceNote:
    "Position from Lichess game OlPGQslG (Lichess open database, CC0).",
  publishedAt: new Date("2026-12-03T00:00:00Z"),
} satisfies ContentMeta;

export const content = {
  mode: "last_move",
  fen: "r1b1q2r/ppp5/2nb1kPp/2n1p3/2Bp3Q/6B1/PPP3PP/RN3RK1 b - - 0 16",
  solutionPlies: [
    {
      fromFile: "f",
      fromRank: 5,
      toFile: "g",
      toRank: 6,
      unpromote: false,
      special: "en_passant",
    },
  ],
} satisfies ContentFile;
