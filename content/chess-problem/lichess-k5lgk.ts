import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-k5lgk",
  title: "Daily 2027-04-16",
  difficulty: 5,
  sourceNote: "Lichess puzzle K5LGK",
  daily: "2027-04-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3rnk1/ppp1qpbn/3p4/3Pp1Q1/2P1P3/2N2PB1/PP3P2/2K3RR w - - 0 1",
} satisfies ContentFile;
