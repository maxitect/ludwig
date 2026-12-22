import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-14",
  title: "Daily cipher, 14 March",
  difficulty: 5,
  daily: "2027-03-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "look for the cup that nobody will admit to having used",
  given: ["c", "f", "m", "p", "r", "s", "v"],
} satisfies Content;
