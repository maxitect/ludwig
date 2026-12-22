import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-02",
  title: "Daily cipher, 2 January",
  difficulty: 4,
  daily: "2027-01-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "a good detective listens to the part that people rush through",
  given: ["e", "h", "i", "l", "n", "s", "t"],
} satisfies Content;
