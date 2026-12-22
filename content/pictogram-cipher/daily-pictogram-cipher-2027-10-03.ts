import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-03",
  title: "Daily cipher, 3 October",
  difficulty: 5,
  daily: "2027-10-03",
} satisfies ContentMeta;

export const content = {
  plaintext: "the shed key hangs on a nail where any passing person could reach it",
  given: ["a", "e", "k", "t", "y"],
} satisfies Content;
