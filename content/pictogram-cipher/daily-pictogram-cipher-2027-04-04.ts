import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-04",
  title: "Daily cipher, 4 April",
  difficulty: 5,
  daily: "2027-04-04",
} satisfies ContentMeta;

export const content = {
  plaintext: "do not ask why he ran until you know who was behind him",
  given: ["b", "m", "r", "t", "u", "y"],
} satisfies Content;
