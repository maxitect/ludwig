import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-kghft",
  title: "Daily 2027-02-02",
  difficulty: 2,
  sourceNote: "Lichess puzzle kgHFT",
  daily: "2027-02-02",
} satisfies ContentMeta;

export const content = {
  mateIn: 1,
  fen: "r1bqk2r/ppp2pbp/2n1p1p1/8/3Pn3/3B1Q2/PPP1N1PP/R1B2RK1 w kq - 0 1",
} satisfies ContentFile;
