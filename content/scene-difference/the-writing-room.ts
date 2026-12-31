import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "the-writing-room",
  title: "The Writing Room",
  difficulty: 3,
  publishedAt: new Date("2027-02-01T00:00:00Z"),
  reviewNote:
    "Made by `scripts/dev/gen-scene.mts study --seed 1950 --differences 5` (T334), measured at 4 of 5. The title, the notes and the difficulty are a curator's.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "study-1950",
  differences: [
    {
      region: { min: { x: -610, y: 0, z: -2230 }, max: { x: 290, y: 1146, z: -1090 } },
      note: "The high-backed chair at the desk has been moved to the left, towards the fire.",
    },
    {
      region: { min: { x: 2101, y: 894, z: -1623 }, max: { x: 2441, y: 1234, z: -1201 } },
      note: "The top parcel has gone from the pair on the cabinet.",
    },
    {
      region: { min: { x: -2236, y: 714, z: -777 }, max: { x: -1895, y: 2237, z: -260 } },
      note: "A wreath has appeared over the mantel.",
    },
    {
      region: { min: { x: 408, y: 724, z: -2400 }, max: { x: 813, y: 1487, z: -2002 } },
      note: "The vase of berries has gone from the desk.",
    },
    {
      region: { min: { x: 1690, y: 1144, z: -2400 }, max: { x: 2030, y: 1484, z: -2086 } },
      note: "The bookcase to the right of the window has a gap in it: three of its five matching volumes are gone.",
    },
  ],
} satisfies Content;
