import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-30",
  title: "Daily cipher, 30 January",
  difficulty: 4,
  daily: "2027-01-30",
} satisfies ContentMeta;

export const content = {
  plaintext: "ask the man at the corner shop who bought the string last week",
  given: ["b", "c", "e", "k", "l", "m", "p", "r", "t", "w"],
} satisfies Content;
