import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-12-05",
  title: "Daily cipher, 5 December",
  difficulty: 5,
  daily: "2027-12-05",
} satisfies ContentMeta;

export const content = {
  plaintext: "the rope was cut with a clean blade and not worn through by the wind",
  given: ["c", "i", "p", "s", "u", "y"],
} satisfies Content;
