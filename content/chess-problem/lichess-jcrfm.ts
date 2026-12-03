import type { ContentMeta } from "../../scripts/content-files";
import type { ContentFile } from "../../src/puzzles/chess-problem/schema";

export const meta = {
  slug: "lichess-jcrfm",
  title: "Daily 2027-03-16",
  difficulty: 4,
  sourceNote: "Lichess puzzle JcRfM",
  daily: "2027-03-16",
} satisfies ContentMeta;

export const content = {
  mateIn: 2,
  fen: "r1b2rk1/pppp1ppp/8/8/2Bn4/2N2Q2/PqPK2PP/4R2R w - - 0 1",
} satisfies ContentFile;
