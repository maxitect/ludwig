import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-13",
  title: "Daily cipher, 13 April",
  difficulty: 2,
  daily: "2027-04-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "an empty biscuit tin means somebody sat up far later than they admit.",
  shift: 16,
} satisfies Content;
