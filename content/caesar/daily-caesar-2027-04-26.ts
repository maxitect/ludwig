import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-04-26",
  title: "Daily cipher, 26 April",
  difficulty: 1,
  daily: "2027-04-26",
} satisfies ContentMeta;

export const content = {
  plaintext: "your first theory is a visitor, so do not let it unpack.",
  shift: 22,
} satisfies Content;
