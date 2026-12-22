import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-16",
  title: "Daily cipher, 16 May",
  difficulty: 5,
  daily: "2027-05-16",
} satisfies ContentMeta;

export const content = {
  plaintext: "when the whole street is quiet someone is watching from behind a blind",
  given: ["b", "d", "f", "g", "l"],
} satisfies Content;
