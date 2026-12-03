import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-zipyk",
  title: "Daily 2027-11-09",
  difficulty: 2,
  sourceNote: "Lichess puzzle zIpYk",
  daily: "2027-11-09",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r4rk1/1bpq1N2/p4p1p/1p2p2Q/4P3/3P4/PPP3PP/n4RK1 w - - 0 1",
} satisfies ContentFile;
