import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xsssm",
  title: "Daily 2027-06-05",
  difficulty: 5,
  sourceNote: "Lichess puzzle xSssM",
  daily: "2027-06-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2r1k3/p2n4/3B2p1/3Q2Pp/q2P4/4PP2/P2rNKP1/8 w - - 0 1",
} satisfies ContentFile;
