import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-17",
  title: "Daily cipher, 17 October",
  difficulty: 5,
  daily: "2027-10-17",
} satisfies ContentMeta;

export const content = {
  plaintext: "the postcard shows a sunny beach but the ink has run in the rain",
  given: ["d", "h", "p", "r", "u"],
} satisfies Content;
