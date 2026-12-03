import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-oiev4",
  title: "Daily 2027-07-11",
  difficulty: 1,
  sourceNote: "Lichess puzzle OIEv4",
  daily: "2027-07-11",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1b1r1k1/pp4pp/1nn5/5p1Q/2P4q/2NBP1b1/P4PPP/R1B2RK1 w - - 0 1",
} satisfies ContentFile;
