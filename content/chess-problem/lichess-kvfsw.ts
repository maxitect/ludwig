import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kvfsw",
  title: "Daily 2027-10-24",
  difficulty: 1,
  sourceNote: "Lichess puzzle kvfSw",
  daily: "2027-10-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b1r2k/pp4np/2p5/3p2q1/2PQ4/1B5P/PP3PP1/4RRK1 w - - 0 1",
} satisfies ContentFile;
