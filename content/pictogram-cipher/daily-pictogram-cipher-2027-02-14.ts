import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-14",
  title: "Daily cipher, 14 February",
  difficulty: 5,
  daily: "2027-02-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "the parcel was heavy when it left the shop and light when it got here",
  given: ["e", "h", "p", "r", "s"],
} satisfies Content;
