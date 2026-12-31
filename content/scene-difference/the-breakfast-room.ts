import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "the-breakfast-room",
  title: "The Breakfast Room",
  difficulty: 2,
  publishedAt: new Date("2027-01-18T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts dining-room --seed 174 --differences 6` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "dining-room-174",
  differences: [
    {
      region: { min: { x: -466, y: 874, z: -2369 }, max: { x: -100, y: 1214, z: -1907 } },
      note: "The bowl of fruit has gone from the sideboard.",
    },
    {
      region: { min: { x: 219, y: 0, z: -1591 }, max: { x: 1131, y: 1146, z: -509 } },
      note: "The far chair on the fire's side of the table has been pulled out from it.",
    },
    {
      region: { min: { x: -1823, y: 724, z: -2400 }, max: { x: -1483, y: 1064, z: -2156 } },
      note: "The row of books on the cabinet is shorter: three of its seven are gone.",
    },
    {
      region: { min: { x: -246, y: 1354, z: -2400 }, max: { x: 206, y: 1976, z: -2325 } },
      note: "A picture has appeared on the wall over the sideboard.",
    },
    {
      region: { min: { x: -2358, y: 1306, z: -2400 }, max: { x: -1626, y: 1886, z: -2326 } },
      note: "The mirror over the cabinet is gone.",
    },
    {
      region: { min: { x: -2320, y: 724, z: -2400 }, max: { x: -1924, y: 1064, z: -1971 } },
      note: "A hat has appeared on the cabinet.",
    },
  ],
} satisfies Content;
