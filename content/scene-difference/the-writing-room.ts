import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "the-writing-room",
  title: "The Writing Room",
  difficulty: 2,
  publishedAt: new Date("2027-02-01T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts study --seed 179 --differences 5` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "study-179",
  differences: [
    {
      region: { min: { x: -263, y: 0, z: -2193 }, max: { x: 403, y: 1146, z: -967 } },
      note: "The high-backed chair has been turned from the desk towards the fire.",
    },
    {
      region: { min: { x: 1007, y: 534, z: 252 }, max: { x: 1347, y: 874, z: 503 } },
      note: "A photograph has appeared on the side table.",
    },
    {
      region: { min: { x: -2286, y: 714, z: -647 }, max: { x: -1945, y: 2237, z: -130 } },
      note: "The wreath over the mantel is gone.",
    },
    {
      region: { min: { x: -1116, y: 0, z: 382 }, max: { x: -734, y: 340, z: 776 } },
      note: "The front left corner of the rug has been turned over.",
    },
    {
      region: { min: { x: 2124, y: 724, z: -1127 }, max: { x: 2464, y: 1487, z: -370 } },
      note: "A vase of berries has appeared on the cabinet.",
    },
  ],
} satisfies Content;
