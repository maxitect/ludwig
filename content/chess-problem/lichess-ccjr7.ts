import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-ccjr7",
  title: "Daily 2027-02-24",
  difficulty: 4,
  sourceNote: "Lichess puzzle cCjr7",
  daily: "2027-02-24",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2rkr3/ppp2RQ1/3p2p1/3Pp3/4P1q1/8/PP6/2Kb4 w - - 0 1",
} satisfies ContentFile;
