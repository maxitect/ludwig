import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-23",
  title: "Daily cipher, 23 May",
  difficulty: 5,
  daily: "2027-05-23",
} satisfies ContentMeta;

export const content = {
  plaintext: "if a lock is new and the door is old you should wonder who paid",
  given: ["c", "f", "k", "o", "p"],
} satisfies Content;
