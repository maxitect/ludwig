import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-s1ydm",
  title: "Daily 2027-11-25",
  difficulty: 3,
  sourceNote: "Lichess puzzle s1YDm",
  daily: "2027-11-25",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "6k1/2p4p/rp1p2p1/4n3/p1r4Q/P1P1n3/6PP/5RK1 w - - 0 1",
} satisfies ContentFile;
