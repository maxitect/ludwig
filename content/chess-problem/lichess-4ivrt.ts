import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-4ivrt",
  title: "Daily 2027-08-22",
  difficulty: 3,
  sourceNote: "Lichess puzzle 4IVRT",
  daily: "2027-08-22",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "rn1qkb1r/ppp2ppp/3p2n1/4N3/2B1P3/2N4P/PPPP1PP1/R1Bb1RK1 w kq - 0 1",
} satisfies ContentFile;
