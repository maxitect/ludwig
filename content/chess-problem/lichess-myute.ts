import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-myute",
  title: "Daily 2027-03-22",
  difficulty: 5,
  sourceNote: "Lichess puzzle myUTe",
  daily: "2027-03-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r2nk2r/2q2ppp/pp1b4/2pp4/P3N3/5N2/1PP2PPP/R1B1R1K1 w kq - 0 1",
} satisfies ContentFile;
