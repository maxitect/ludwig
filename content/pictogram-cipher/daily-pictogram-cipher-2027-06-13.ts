import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-13",
  title: "Daily cipher, 13 June",
  difficulty: 5,
  daily: "2027-06-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "the roof was still dry under the box so it was put there first",
  given: ["b", "n", "p", "u", "w", "x"],
} satisfies Content;
