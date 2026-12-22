import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-21",
  title: "Daily cipher, 21 March",
  difficulty: 5,
  daily: "2027-03-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "some things are hidden simply by leaving them where all can see",
  given: ["b", "c", "m", "o", "v"],
} satisfies Content;
