import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-20",
  title: "Daily cipher, 20 November",
  difficulty: 4,
  daily: "2027-11-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "the key turns so easily that someone must have been using it often",
  given: ["e", "k", "n", "s", "t", "v", "y"],
} satisfies Content;
