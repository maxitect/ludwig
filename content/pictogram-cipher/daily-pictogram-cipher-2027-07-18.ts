import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-18",
  title: "Daily cipher, 18 July",
  difficulty: 5,
  daily: "2027-07-18",
} satisfies ContentMeta;

export const content = {
  plaintext: "never accept a lift from anyone you are about to question",
  given: ["b", "i", "l", "m", "v"],
} satisfies Content;
