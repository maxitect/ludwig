import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-xrydt",
  title: "Daily 2027-01-09",
  difficulty: 3,
  sourceNote: "Lichess puzzle xRyDt",
  daily: "2027-01-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn3r2/4q2k/2p3R1/1p1pN2p/p2Pnp1P/8/PPP5/2KR2Q1 w - - 0 1",
} satisfies ContentFile;
