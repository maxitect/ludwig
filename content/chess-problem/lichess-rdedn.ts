import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-rdedn",
  title: "Daily 2027-05-26",
  difficulty: 5,
  sourceNote: "Lichess puzzle RDEdn",
  daily: "2027-05-26",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5rk1/1p1nr3/p2p3p/3P4/2PB2nq/1P2Rp2/P1Q2RP1/1B4K1 w - - 0 1",
} satisfies ContentFile;
