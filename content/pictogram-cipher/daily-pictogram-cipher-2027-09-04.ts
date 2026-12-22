import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-04",
  title: "Daily cipher, 4 September",
  difficulty: 4,
  daily: "2027-09-04",
} satisfies ContentMeta;

export const content = {
  plaintext: "the chalk on his sleeve did not come from any school near here",
  given: ["d", "e", "f", "h", "m", "n", "o"],
} satisfies Content;
