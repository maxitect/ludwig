import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-0ybrm",
  title: "Daily 2027-03-29",
  difficulty: 2,
  sourceNote: "Lichess puzzle 0ybrM",
  daily: "2027-03-29",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "8/8/3n1p2/1p1Pkppp/1Np5/2P1KPPP/1P6/8 w - - 0 1",
} satisfies ContentFile;
