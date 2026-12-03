import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zogqo",
  title: "Daily 2027-09-22",
  difficulty: 4,
  sourceNote: "Lichess puzzle Zogqo",
  daily: "2027-09-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r1k1/p1p2p1p/5Qp1/2pp1N1n/8/1P3P2/P1P2q1P/6RK w - - 0 1",
} satisfies ContentFile;
