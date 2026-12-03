import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-z1s8r",
  title: "Daily 2027-11-27",
  difficulty: 5,
  sourceNote: "Lichess puzzle z1s8r",
  daily: "2027-11-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2k4/p1qP3r/4Q1b1/1B1p4/N2P3p/P6P/1K2p1p1/R4qR1 w - - 0 1",
} satisfies ContentFile;
