import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jvtqp",
  title: "Daily 2027-03-15",
  difficulty: 3,
  sourceNote: "Lichess puzzle jVTqp",
  daily: "2027-03-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b2rk1/pp2pN1p/2n2nBQ/3p4/3P4/2P4P/P4PP1/qN2R1K1 w - - 0 1",
} satisfies ContentFile;
