import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-2q0al",
  title: "Daily 2027-07-14",
  difficulty: 4,
  sourceNote: "Lichess puzzle 2Q0al",
  daily: "2027-07-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r6k/pp1QR2p/2p3p1/2P3qn/1P6/6P1/P5BP/b5K1 w - - 0 1",
} satisfies ContentFile;
