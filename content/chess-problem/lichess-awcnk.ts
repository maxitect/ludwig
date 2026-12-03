import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-awcnk",
  title: "Daily 2027-04-27",
  difficulty: 1,
  sourceNote: "Lichess puzzle AwCNK",
  daily: "2027-04-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "1r4rk/3nqp2/2p1p3/p1Pp2Rn/1p1P1P1P/4P3/PP3P2/1NK3R1 w - - 0 1",
} satisfies ContentFile;
