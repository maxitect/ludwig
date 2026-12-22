import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-29",
  title: "Daily cipher, 29 May",
  difficulty: 4,
  daily: "2027-05-29",
} satisfies ContentMeta;

export const content = {
  plaintext: "some people are very generous with details that nobody wanted",
  given: ["e", "g", "l", "o", "p", "t", "u"],
} satisfies Content;
