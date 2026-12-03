import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-diyfc",
  title: "Daily 2027-05-24",
  difficulty: 3,
  sourceNote: "Lichess puzzle DiYfc",
  daily: "2027-05-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1k1r4/pp4R1/2p2p1p/Q2q3P/5P2/PP6/K1P5/8 w - - 0 1",
} satisfies ContentFile;
