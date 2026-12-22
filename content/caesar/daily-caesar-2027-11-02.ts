import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-02",
  title: "Daily cipher, 2 November",
  difficulty: 2,
  daily: "2027-11-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "the choir was one voice short on sunday, and nobody will say whose.",
  shift: 6,
} satisfies Content;
