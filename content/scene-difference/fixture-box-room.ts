import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/scene-difference/schema";

export const meta = {
  slug: "fixture-box-room",
  title: "The Box Room",
  difficulty: 1,
  publishedAt: new Date("2026-12-09T00:00:00Z"),
  reviewNote:
    "A greybox test room for the scene-difference type (T236), judged only for function. Three changes: one moved, one removed (standing clear of the wall), one recoloured.",
} satisfies ContentMeta;

export const content = {
  sceneKey: "fixture-box-room",
  differences: [
    {
      region: { min: { x: 700, y: 0, z: -1150 }, max: { x: 1550, y: 420, z: -550 } },
      note: "The crate has been pushed along the floor, about a foot to the right of where it stood.",
    },
    {
      region: { min: { x: -1250, y: 0, z: -1150 }, max: { x: -850, y: 1050, z: -550 } },
      note: "The post that stood in front of the cabinet is gone; only the bare floor and the wall behind remain.",
    },
    {
      region: { min: { x: -250, y: 700, z: -1100 }, max: { x: 250, y: 1100, z: -700 } },
      note: "The box on the table was red. Now it is the colour of ink.",
    },
  ],
} satisfies Content;
