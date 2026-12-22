import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-06",
  title: "Daily cipher, 6 March",
  difficulty: 4,
  daily: "2027-03-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "he wiped his feet at the door which is not what a stranger does",
  given: ["d", "e", "f", "h", "p", "t", "w"],
} satisfies Content;
