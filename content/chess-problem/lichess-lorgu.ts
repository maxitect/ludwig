import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-lorgu",
  title: "Daily 2027-12-01",
  difficulty: 4,
  sourceNote: "Lichess puzzle loRGU",
  daily: "2027-12-01",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4k1r/ppp4p/n3bp2/2bNp2B/4P3/3P4/PPP3PP/R1B1K2n w Q - 0 1",
} satisfies ContentFile;
