import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-givip",
  title: "Daily 2027-09-27",
  difficulty: 4,
  sourceNote: "Lichess puzzle giVip",
  daily: "2027-09-27",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r4rk1/pppn1p2/3p2p1/4p3/2B4q/P1PQ1P2/1PP2P1P/6RK w - - 0 1",
} satisfies ContentFile;
