import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-yolrx",
  title: "Daily 2027-11-29",
  difficulty: 2,
  sourceNote: "Lichess puzzle YolrX",
  daily: "2027-11-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r3q2k/ppp2Q1p/7p/2n5/2B3b1/8/PPP2PPP/1K6 w - - 0 1",
} satisfies ContentFile;
