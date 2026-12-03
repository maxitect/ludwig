import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ekdvl",
  title: "Daily 2027-02-17",
  difficulty: 2,
  sourceNote: "Lichess puzzle EKDVL",
  daily: "2027-02-17",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2b2rk1/6p1/1p2p2p/p2p4/6R1/1P1BPrRP/P1P5/6K1 w - - 0 1",
} satisfies ContentFile;
