import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "the-dining-room",
  title: "The Dining Room",
  difficulty: 4,
  publishedAt: new Date("2026-12-31T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts dining-room --seed 110 --differences 6` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "dining-room-110",
  differences: [
    {
      region: { min: { x: -246, y: 1296, z: -2400 }, max: { x: 287, y: 2000, z: -2349 } },
      note: "The picture over the sideboard hangs crooked.",
    },
    {
      region: { min: { x: -576, y: 874, z: -2291 }, max: { x: -93, y: 1214, z: -2052 } },
      note: "A row of Christmas cards has appeared on the sideboard.",
    },
    {
      region: { min: { x: -612, y: 733, z: 158 }, max: { x: -272, y: 1073, z: 312 } },
      note: "The nearest place on the window's side of the table has lost its napkin.",
    },
    {
      region: { min: { x: 63, y: 724, z: -87 }, max: { x: 436, y: 1064, z: 444 } },
      note: "The nearest place on the fire's side of the table has been cleared away.",
    },
    {
      region: { min: { x: -1406, y: 0, z: 162 }, max: { x: -1024, y: 340, z: 556 } },
      note: "The front left corner of the rug has been turned over.",
    },
    {
      region: { min: { x: -73, y: 874, z: -2334 }, max: { x: 277, y: 1214, z: -2047 } },
      note: "The photograph on the sideboard has been moved to the right, towards the candle.",
    },
  ],
} satisfies Content;
