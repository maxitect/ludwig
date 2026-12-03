import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ap7sl",
  title: "Daily 2027-05-15",
  difficulty: 4,
  sourceNote: "Lichess puzzle Ap7sl",
  daily: "2027-05-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "4r2Q/ppp2p2/2bk4/4R3/2P5/1K1P1q2/PP5P/8 w - - 0 1",
} satisfies ContentFile;
