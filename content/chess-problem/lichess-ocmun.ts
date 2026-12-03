import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ocmun",
  title: "Daily 2027-07-31",
  difficulty: 1,
  sourceNote: "Lichess puzzle OCmUn",
  daily: "2027-07-31",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r2qrk2/pbp3b1/1p5p/7Q/2B5/2N1p3/PPP2PP1/2K5 w - - 0 1",
} satisfies ContentFile;
