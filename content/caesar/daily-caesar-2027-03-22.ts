import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-22",
  title: "Daily cipher, 22 March",
  difficulty: 1,
  daily: "2027-03-22",
} satisfies ContentMeta;

export const content = {
  plaintext: "snow is the best constable we have, for it writes down every visitor.",
  shift: 4,
} satisfies Content;
