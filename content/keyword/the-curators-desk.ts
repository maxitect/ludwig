import type { ContentMeta } from "../../scripts/content-files";
import { secondCasePublishedAt } from "../../src/config/second-case";
import type { Content } from "../../src/puzzles/keyword/schema";

export const meta = {
  slug: "the-curators-desk",
  title: "The Curator's Desk",
  difficulty: 2,
  publishedAt: secondCasePublishedAt(),
  hidden: { caseSlug: "the-missing-moon", casePosition: 1 },
} satisfies ContentMeta;

export const content = {
  plaintext: "gilbert, i am for the eight o'clock train. the lamps are yours to put out. h.v.",
  keyword: "tellurion",
} satisfies Content;
