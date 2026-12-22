import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-27",
  title: "Daily cipher, 27 March",
  difficulty: 4,
  daily: "2027-03-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "the bell above the shop door did not ring when the thief came in",
  given: ["e", "g", "h", "m", "o", "p", "s"],
} satisfies Content;
