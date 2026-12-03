import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ws4cu",
  title: "Daily 2027-03-27",
  difficulty: 5,
  sourceNote: "Lichess puzzle Ws4CU",
  daily: "2027-03-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1n6/3r4/2n1Qpkp/6p1/6PP/3p4/5P2/6K1 w - - 0 1",
} satisfies ContentFile;
