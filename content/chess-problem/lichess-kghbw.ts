import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kghbw",
  title: "Daily 2027-11-15",
  difficulty: 3,
  sourceNote: "Lichess puzzle kGhbw",
  daily: "2027-11-15",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "bk1r2r1/3nq1bp/1p2pn2/1N1p4/2pP1p2/2P2N2/1PB2PPP/Q4RK1 w - - 0 1",
} satisfies ContentFile;
