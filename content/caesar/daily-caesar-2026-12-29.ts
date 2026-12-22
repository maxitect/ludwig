import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2026-12-29",
  title: "Daily cipher, 29 December",
  difficulty: 2,
  daily: "2026-12-29",
} satisfies ContentMeta;

export const content = {
  plaintext: "put the kettle on, constable, we are going to be here a while.",
  shift: 19,
} satisfies Content;
