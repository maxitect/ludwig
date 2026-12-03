import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jbqxf",
  title: "Daily 2027-10-07",
  difficulty: 4,
  sourceNote: "Lichess puzzle JBqxf",
  daily: "2027-10-07",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r3r1k1/pp1n1ppp/1q2bP2/3p4/8/2pQP3/PP2BPP1/2KR2NR w - - 0 1",
} satisfies ContentFile;
