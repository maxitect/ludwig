import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "the-note-under-the-door",
  title: "The Note Under the Door",
  difficulty: 2,
  sourceNote: "Original puzzle by the Ludwig authors.",
  publishedAt: stepPublishedAt(2),
  volume: "the-snowed-in-case",
  volumePosition: 2,
} satisfies ContentMeta;

export const content = {
  plaintext:
    "come at eleven when the carols are done. not by the corridor. bring what you owe.",
  shift: 9,
} satisfies Content;
