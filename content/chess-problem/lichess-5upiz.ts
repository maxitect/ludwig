import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-5upiz",
  title: "Daily 2027-01-08",
  difficulty: 2,
  sourceNote: "Lichess puzzle 5upIz",
  daily: "2027-01-08",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn1q2k1/5r2/2pb2p1/3p2P1/pp1P3R/P1N2N2/1PP2P2/1K5R w - - 0 1",
} satisfies ContentFile;
