import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-02",
  title: "Daily cipher, 2 May",
  difficulty: 5,
  daily: "2027-05-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "he took his own pen to the meeting which he has never done before",
  given: ["b", "d", "f", "k", "p", "r"],
} satisfies Content;
