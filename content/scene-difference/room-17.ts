import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "room-17",
  title: "Room 17",
  difficulty: 3,
  publishedAt: new Date("2027-01-25T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts hotel-bedroom --seed 119 --differences 6` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "hotel-bedroom-119",
  differences: [
    {
      region: { min: { x: -1658, y: 0, z: -1313 }, max: { x: -762, y: 816, z: -22 } },
      note: "The barrel chair has been turned to face the front of the room.",
    },
    {
      region: { min: { x: 418, y: 1284, z: -2145 }, max: { x: 758, y: 1624, z: -1812 } },
      note: "The row of books on the mantel is shorter: three of its seven are gone.",
    },
    {
      region: { min: { x: -226, y: 1624, z: -2026 }, max: { x: 226, y: 2246, z: -1949 } },
      note: "A picture has appeared over the mantel.",
    },
    {
      region: { min: { x: 1693, y: 1296, z: -2400 }, max: { x: 2226, y: 2000, z: -2349 } },
      note: "The picture over the chest of drawers hangs crooked.",
    },
    {
      region: { min: { x: 1437, y: 0, z: 159 }, max: { x: 2113, y: 340, z: 524 } },
      note: "The slippers have been moved along the floor, away from the rug.",
    },
    {
      region: { min: { x: -728, y: 1284, z: -2159 }, max: { x: -296, y: 1632, z: -1839 } },
      note: "The clock has gone from the mantel.",
    },
  ],
} satisfies Content;
