import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-5rymo",
  title: "Daily 2027-06-30",
  difficulty: 5,
  sourceNote: "Lichess puzzle 5ryMo",
  daily: "2027-06-30",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "2Q5/pp2qkp1/2p4p/3p4/3P2Pb/2PB3P/PP4K1/8 w - - 0 1",
} satisfies ContentFile;
