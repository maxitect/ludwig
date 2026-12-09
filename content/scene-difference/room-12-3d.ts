import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "room-12-3d",
  title: "Room 12 in 3D",
  difficulty: 2,
  publishedAt: stepPublishedAt(3),
  volume: "the-snowed-in-case",
  volumePosition: 3,
  reviewNote:
    "Room 12 modelled in the manner of Frank Lloyd Wright (T245). The window and the fire carry step 3's fact, so the puzzle opens with step 3 and never before. The other five changes are ordinary.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "room-12",
  differences: [
    {
      region: { min: { x: 2560, y: 860, z: -1770 }, max: { x: 2765, y: 1970, z: -530 } },
      note: "Frost has sealed the join of the two casements, and the snow lies smooth against the glass outside: the window was frozen shut under unbroken snow.",
    },
    {
      region: { min: { x: -470, y: 245, z: -2370 }, max: { x: 470, y: 800, z: -2010 } },
      note: "The fire that was burning at ten is a deep bed of ash, still smoking in the morning: the fire in Room 12 burned all night.",
    },
    {
      region: { min: { x: 640, y: 1310, z: -2000 }, max: { x: 960, y: 1720, z: -1820 } },
      note: "The candle on the shelf has burnt down by a third.",
    },
    {
      region: { min: { x: 650, y: 0, z: -1450 }, max: { x: 1650, y: 820, z: -40 } },
      note: "The barrel chair has been pulled back from the table and turned.",
    },
    {
      region: { min: { x: -2380, y: 240, z: -1540 }, max: { x: -1830, y: 720, z: -1000 } },
      note: "The coverlet has been turned back at the far corner, by the hearth.",
    },
    {
      region: { min: { x: -1130, y: 0, z: 90 }, max: { x: -690, y: 120, z: 530 } },
      note: "The front corner of the rug has been turned over.",
    },
    {
      region: { min: { x: -2230, y: 1330, z: -2400 }, max: { x: -1670, y: 1945, z: -2340 } },
      note: "The print over the cabinet hangs crooked.",
    },
  ],
} satisfies Content;
