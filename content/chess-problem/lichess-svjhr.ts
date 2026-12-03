import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-svjhr",
  title: "Daily 2027-05-08",
  difficulty: 2,
  sourceNote: "Lichess puzzle svJhr",
  daily: "2027-05-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1bqrbk1/p4p2/1p2pn1Q/6N1/1n1P4/2N5/PP3PPP/RB2K2R w KQ - 0 1",
} satisfies ContentFile;
