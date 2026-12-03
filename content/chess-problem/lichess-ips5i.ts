import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ips5i",
  title: "Daily 2027-09-03",
  difficulty: 5,
  sourceNote: "Lichess puzzle iPs5I",
  daily: "2027-09-03",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2rrb3/pp3pQ1/3kp1N1/q2p4/3P4/6P1/1P2PPBP/2R3K1 w - - 0 1",
} satisfies ContentFile;
