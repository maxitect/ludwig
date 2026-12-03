import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-wpd1m",
  title: "Daily 2027-07-22",
  difficulty: 2,
  sourceNote: "Lichess puzzle WPD1M",
  daily: "2027-07-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1Q3b1r/p3kp2/4q2p/2p1p3/8/1p2P3/PP3PPP/2KR4 w - - 0 1",
} satisfies ContentFile;
