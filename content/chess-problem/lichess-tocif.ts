import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-tocif",
  title: "Daily 2027-05-09",
  difficulty: 3,
  sourceNote: "Lichess puzzle TOciF",
  daily: "2027-05-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2qr2Q/pp2k1p1/2n1p2p/3p4/3P1Pnb/P1N5/1PB2PPP/5RK1 w - - 0 1",
} satisfies ContentFile;
