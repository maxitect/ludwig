import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-23",
  title: "Daily cipher, 23 October",
  difficulty: 4,
  daily: "2027-10-23",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is mud on the top stair but not a trace on the one below",
  given: ["b", "d", "e", "l", "m", "p", "t"],
} satisfies Content;
