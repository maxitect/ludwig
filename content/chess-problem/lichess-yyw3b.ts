import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-yyw3b",
  title: "Daily 2027-02-18",
  difficulty: 3,
  sourceNote: "Lichess puzzle YYw3b",
  daily: "2027-02-18",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn1q1bnr/ppp1p1kp/5pp1/3B3P/3PP1b1/8/PPP2PP1/RNB1K1NR w KQ - 0 1",
} satisfies ContentFile;
