import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-dq9eq",
  title: "Daily 2027-02-14",
  difficulty: 4,
  sourceNote: "Lichess puzzle Dq9eQ",
  daily: "2027-02-14",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "1r5r/p4kp1/3B2p1/2p2p2/3bN1n1/1P1P2P1/P3RPB1/6K1 w - - 0 1",
} satisfies ContentFile;
