import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-18",
  title: "Daily cipher, 18 April",
  difficulty: 5,
  daily: "2027-04-18",
} satisfies ContentMeta;

export const content = {
  plaintext: "we found the other glove under the seat of the last bus home",
  given: ["b", "d", "g", "m", "n", "r", "w"],
} satisfies Content;
