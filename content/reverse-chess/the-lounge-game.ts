import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { ContentFile } from "../../src/puzzles/reverse-chess/schema";

export const meta = {
  slug: "the-lounge-game",
  title: "The Lounge Game",
  difficulty: 3,
  sourceNote:
    "Original position, built from a proof game by the Ludwig authors.",
  publishedAt: stepPublishedAt(5),
  volume: "the-snowed-in-case",
  volumePosition: 5,
} satisfies ContentMeta;

// Proof game: c3 e6 Qb3 e5 d3 d5 Nd2 Bc5 Ndf3 Qe7 e4 a5 exd5 Nf6 d4 e4 Ke2 Bd6 c4 exf3+
export const content = {
  mode: "last_move",
  fen: "rnb1k2r/1pp1qppp/3b1n2/p2P4/2PP4/1Q3p2/PP2KPPP/R1B2BNR w kq - 0 11",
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
