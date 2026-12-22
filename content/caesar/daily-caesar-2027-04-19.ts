import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-19",
  title: "Daily cipher, 19 April",
  difficulty: 1,
  daily: "2027-04-19",
} satisfies ContentMeta;

export const content = {
  plaintext: "when in doubt, go and look; it is astonishing how seldom anyone does.",
  shift: 1,
} satisfies Content;
