import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-21",
  title: "Daily cipher, 21 November",
  difficulty: 5,
  daily: "2027-11-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "a coat on the wrong hook may be the only sign that a guest called",
  given: ["b", "i", "k", "m", "s", "w"],
} satisfies Content;
