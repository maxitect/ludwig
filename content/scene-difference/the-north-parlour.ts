import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "the-north-parlour",
  title: "The North Parlour",
  difficulty: 3,
  publishedAt: new Date("2027-01-11T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts parlour --seed 41 --differences 6` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "parlour-41",
  differences: [
    {
      region: { min: { x: -2629, y: 1144, z: -2400 }, max: { x: -2289, y: 1484, z: -2096 } },
      note: "The bookcase has a gap in it: three of its five matching volumes are gone.",
    },
    {
      region: { min: { x: 1008, y: 214, z: -2400 }, max: { x: 1392, y: 602, z: -1949 } },
      note: "A basket of logs has appeared on the hearth, to the right of the fire.",
    },
    {
      region: { min: { x: 328, y: 1284, z: -2061 }, max: { x: 1013, y: 1624, z: -1822 } },
      note: "The row of Christmas cards on the mantel has been moved to the right, away from the photograph.",
    },
    {
      region: { min: { x: -713, y: 1284, z: -2159 }, max: { x: -281, y: 1632, z: -1839 } },
      note: "The clock has gone from the mantel.",
    },
    {
      region: { min: { x: -226, y: 1606, z: -2026 }, max: { x: 283, y: 2268, z: -1949 } },
      note: "The picture over the mantel hangs crooked.",
    },
    {
      region: { min: { x: 1834, y: 1254, z: -2400 }, max: { x: 2286, y: 1876, z: -2325 } },
      note: "A picture has appeared on the wall over the cabinet.",
    },
  ],
} satisfies Content;
