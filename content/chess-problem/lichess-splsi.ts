import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-splsi",
  title: "Daily 2027-05-05",
  difficulty: 4,
  sourceNote: "Lichess puzzle SPLsi",
  daily: "2027-05-05",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b1kb1r/ppp2Npp/2n2n2/1N3q2/2B1p3/6P1/PPP2P1P/R2QK2R w KQkq - 0 1",
} satisfies ContentFile;
