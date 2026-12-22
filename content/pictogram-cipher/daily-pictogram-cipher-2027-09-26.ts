import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-26",
  title: "Daily cipher, 26 September",
  difficulty: 5,
  daily: "2027-09-26",
} satisfies ContentMeta;

export const content = {
  plaintext: "tea made too strong may mean that the maker was thinking hard",
  given: ["a", "d", "r", "w", "y"],
} satisfies Content;
