import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "room-7",
  title: "Room 7",
  difficulty: 3,
  publishedAt: new Date("2026-12-31T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts hotel-bedroom --seed 47 --differences 6` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "hotel-bedroom-47",
  differences: [
    {
      region: { min: { x: -2375, y: 1353, z: -2400 }, max: { x: -1633, y: 1980, z: -2325 } },
      note: "The picture of the lake, over the chest of drawers, hangs crooked.",
    },
    {
      region: { min: { x: -270, y: 1562, z: -2012 }, max: { x: 247, y: 2237, z: -1919 } },
      note: "The wreath over the mantel is gone.",
    },
    {
      region: { min: { x: -915, y: 1284, z: -2149 }, max: { x: -534, y: 1624, z: -1812 } },
      note: "The row of books on the mantel has been pushed to the left, away from the candle.",
    },
    {
      region: { min: { x: 938, y: 0, z: -1487 }, max: { x: 1862, y: 816, z: -168 } },
      note: "The barrel chair has been turned to face the front of the room.",
    },
    {
      region: { min: { x: 512, y: 1284, z: -2159 }, max: { x: 944, y: 1632, z: -1839 } },
      note: "A clock has appeared at the right-hand end of the mantel.",
    },
    {
      region: { min: { x: -2200, y: 264, z: -1414 }, max: { x: -1688, y: 604, z: -794 } },
      note: "The coverlet has been turned back at its far corner, by the pillows.",
    },
  ],
} satisfies Content;
