import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-23",
  title: "Daily cipher, 23 January",
  difficulty: 4,
  daily: "2027-01-23",
} satisfies ContentMeta;

export const content = {
  plaintext: "never eat the last biscuit while a witness is still talking",
  given: ["e", "h", "i", "l", "t", "u", "w"],
} satisfies Content;
