import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-11",
  title: "Daily cipher, 11 April",
  difficulty: 5,
  daily: "2027-04-11",
} satisfies ContentMeta;

export const content = {
  plaintext: "the porch light was left on and the curtains on that side were open",
  given: ["e", "f", "h", "l", "t"],
} satisfies Content;
