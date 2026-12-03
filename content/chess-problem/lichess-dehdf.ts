import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dehdf",
  title: "Daily 2027-04-23",
  difficulty: 2,
  sourceNote: "Lichess puzzle dEHdF",
  daily: "2027-04-23",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "rnb1qb1r/pp1pk3/2p3Qp/4N1P1/3P1p2/8/PPP3P1/RNB1K2n w Q - 0 1",
} satisfies ContentFile;
