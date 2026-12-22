import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2026-12-27",
  title: "Daily cipher, 27 December",
  difficulty: 5,
  daily: "2026-12-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "if the lamp is still warm then someone has only just left the room",
  given: ["e", "j", "p", "r", "w"],
} satisfies Content;
