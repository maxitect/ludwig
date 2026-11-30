import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { Content } from "../../src/puzzles/spot-difference/schema";

export const meta = {
  slug: "room-12",
  title: "Room 12",
  difficulty: 2,
  sourceNote:
    "Altered from Daniel Marot's engraving (public domain, Metropolitan Museum of Art). The changes are original to Ludwig.",
  publishedAt: stepPublishedAt(3),
  volume: "the-snowed-in-case",
  volumePosition: 3,
} satisfies ContentMeta;

export const content = {
  sceneKey: "room-12",
  differences: [
    { x: 704, y: 328, width: 88, height: 104 },
    { x: 128, y: 440, width: 56, height: 120 },
    { x: 104, y: 120, width: 96, height: 200 },
    { x: 584, y: 176, width: 40, height: 144 },
    { x: 920, y: 360, width: 40, height: 56 },
    { x: 224, y: 512, width: 80, height: 118 },
    { x: 328, y: 552, width: 64, height: 48 },
  ],
} satisfies Content;
