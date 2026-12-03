import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/odd-one-out/schema";

export const meta = {
  slug: "odds-and-ends",
  title: "Odds and Ends",
  difficulty: 2,
  publishedAt: new Date("2026-12-01T00:00:00Z"),
  hidden: { place: "left-middle" },
  reviewNote:
    "Kingfisher, pawnshop, rookery and bishopric each begin with a chess piece (king, pawn, rook, bishop); lighthouse does not. No other property splits one item from four: all five are compound or derived words, two are about birds (kingfisher, rookery) and three are not, pawnshop and lighthouse are buildings and a bishopric is not, and the lengths are 10, 8, 7, 9 and 10.",
} satisfies ContentMeta;

export const content = {
  promptText:
    "Found loose at the back of a drawer. Four of these share something. Which is the odd one out?",
  items: ["Kingfisher", "Pawnshop", "Rookery", "Bishopric", "Lighthouse"],
  solution: {
    itemPosition: 4,
    explanation:
      "Kingfisher, pawnshop, rookery and bishopric each begin with a chess piece: king, pawn, rook and bishop. Lighthouse does not.",
  },
} satisfies Content;
