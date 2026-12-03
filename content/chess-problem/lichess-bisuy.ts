import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-bisuy",
  title: "Daily 2027-05-16",
  difficulty: 5,
  sourceNote: "Lichess puzzle bisuy",
  daily: "2027-05-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "3rkb1r/ppQbpppp/8/1B1p4/7q/4P3/PP3PPP/2R1K2R w Kk - 0 1",
} satisfies ContentFile;
