import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-04-25",
  title: "Daily cipher, 25 April",
  difficulty: 5,
  daily: "2027-04-25",
} satisfies ContentMeta;

export const content = {
  plaintext: "a short walk and a long think will settle most small mysteries",
  given: ["k", "l", "s", "t", "w"],
} satisfies Content;
