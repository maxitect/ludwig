import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zobwh",
  title: "Daily 2027-06-13",
  difficulty: 3,
  sourceNote: "Lichess puzzle zobWH",
  daily: "2027-06-13",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/5ppp/3r4/2p1p3/2N1Q1P1/7q/5P2/6K1 w - - 0 1",
} satisfies ContentFile;
