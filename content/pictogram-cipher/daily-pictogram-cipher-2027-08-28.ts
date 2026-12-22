import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-28",
  title: "Daily cipher, 28 August",
  difficulty: 4,
  daily: "2027-08-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "a sleeping dog tells you the visitor was not a stranger to him",
  given: ["d", "e", "g", "h", "m", "p", "r", "t", "u", "v"],
} satisfies Content;
