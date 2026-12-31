import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "the-morning-room",
  title: "The Morning Room",
  difficulty: 4,
  publishedAt: new Date("2027-02-08T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts parlour --seed 131 --differences 6` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "parlour-131",
  differences: [
    {
      region: { min: { x: -911, y: 1284, z: -2159 }, max: { x: -479, y: 1632, z: -1839 } },
      note: "The small clock has gone from the mantel.",
    },
    {
      region: { min: { x: 644, y: 1319, z: -2119 }, max: { x: 984, y: 1671, z: -1861 } },
      note: "The candle on the mantel has burnt down by half.",
    },
    {
      region: { min: { x: -452, y: 334, z: -1040 }, max: { x: 262, y: 1097, z: -468 } },
      note: "The vase of berries on the low table has been moved to the right, towards the cup.",
    },
    {
      region: { min: { x: 2071, y: 874, z: -2400 }, max: { x: 2411, y: 1214, z: -2164 } },
      note: "A row of books has appeared on top of the low bookcase.",
    },
    {
      region: { min: { x: -236, y: 1585, z: -2026 }, max: { x: 297, y: 2289, z: -1949 } },
      note: "The picture over the mantel hangs crooked.",
    },
    {
      region: { min: { x: 1352, y: 874, z: -2400 }, max: { x: 1693, y: 1214, z: -2067 } },
      note: "The photograph on the low bookcase has been turned to one side.",
    },
  ],
} satisfies Content;
