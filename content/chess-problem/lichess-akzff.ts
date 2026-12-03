import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-akzff",
  title: "Daily 2027-09-06",
  difficulty: 3,
  sourceNote: "Lichess puzzle akzff",
  daily: "2027-09-06",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "5k2/1p2p1b1/4bpQ1/3pB1N1/3P4/P6P/P5PK/2r2q2 w - - 0 1",
} satisfies ContentFile;
