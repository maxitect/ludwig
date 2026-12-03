import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-n9hox",
  title: "Daily 2027-04-02",
  difficulty: 1,
  sourceNote: "Lichess puzzle n9hOx",
  daily: "2027-04-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "2r2rk1/pp3p2/1q2pbbQ/8/4N2P/3n1P2/PP4P1/1K1R3R w - - 0 1",
} satisfies ContentFile;
