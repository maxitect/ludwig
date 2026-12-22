import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-11",
  title: "Daily cipher, 11 September",
  difficulty: 4,
  daily: "2027-09-11",
} satisfies ContentMeta;

export const content = {
  plaintext: "when two friends stop speaking there is often money at the root of it",
  given: ["e", "h", "k", "n", "o", "t", "w"],
} satisfies Content;
