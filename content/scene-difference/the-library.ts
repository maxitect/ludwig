import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "the-library",
  title: "The Library",
  difficulty: 4,
  publishedAt: new Date("2027-01-04T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts study --seed 32 --differences 5` (T334), measured at 5 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "study-32",
  differences: [
    {
      region: { min: { x: -2541, y: 724, z: -1656 }, max: { x: -2200, y: 1064, z: -1304 } },
      note: "The photograph on the cabinet has been turned to face the room.",
    },
    {
      region: { min: { x: -525, y: 0, z: -932 }, max: { x: 415, y: 406, z: -154 } },
      note: "The footstool has been moved away from the easy chair, towards the fire.",
    },
    {
      region: { min: { x: -1356, y: 534, z: 262 }, max: { x: -1001, y: 874, z: 633 } },
      note: "A pile of books has appeared on the side table.",
    },
    {
      region: { min: { x: 2017, y: 742, z: -666 }, max: { x: 2358, y: 2268, z: -157 } },
      note: "The picture over the mantel hangs crooked.",
    },
    {
      region: { min: { x: -2570, y: 1144, z: -2400 }, max: { x: -2230, y: 1484, z: -2086 } },
      note: "The bookcase beside the longcase clock has a gap in it: three of its five matching volumes are gone.",
    },
  ],
} satisfies Content;
