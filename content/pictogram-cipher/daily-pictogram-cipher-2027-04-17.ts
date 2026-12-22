import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-17",
  title: "Daily cipher, 17 April",
  difficulty: 4,
  daily: "2027-04-17",
} satisfies ContentMeta;

export const content = {
  plaintext: "whoever took the clock did not care very much about the time",
  given: ["c", "d", "e", "m", "n", "o", "t"],
} satisfies Content;
