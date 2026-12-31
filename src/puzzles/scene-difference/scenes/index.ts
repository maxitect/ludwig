import type { Scene } from "../schema";
import { sceneOf } from "../plan";
import { scene as fixtureBoxRoom } from "./fixture-box-room/scene";
import { plans } from "./plans";
import { scene as room12 } from "./room-12/scene";

/**
 * Every scene by key. Each one's drawing is `scenes/<key>/room.tsx` (registered in `rooms.ts`), and its committed renders
 * are in `public/scene-difference/<key>/` (`pnpm scenes:render`). A generated room has a plan instead (`plans.ts`,
 * `scripts/dev/gen-scene.mts`): its scene is derived from it.
 */
export const scenes: Readonly<Record<string, Scene>> = {
  "fixture-box-room": fixtureBoxRoom,
  "room-12": room12,
  ...Object.fromEntries(Object.entries(plans).map(([key, plan]) => [key, sceneOf(plan)])),
};

export const getScene = (key: string) => (Object.hasOwn(scenes, key) ? scenes[key] : undefined);

export type Theme = "paper" | "ink";
export type Version = "original" | "altered";

export const renderPath = (key: string, viewpoint: string, theme: Theme, version: Version) =>
  `/scene-difference/${key}/${viewpoint}-${theme}-${version}.webp`;

/**
 * The scenes with a still for their card, every one a published puzzle uses, and the part of the opening view its `thumb`
 * shows, in shares of the render (the same share both ways keeps the aspect). `scripts/dev/make-og.ts` makes the stills.
 */
const cardCrops: Readonly<Record<string, { left: number; top: number; size: number }>> = {
  "room-12": { left: 0.165, top: 0.19, size: 0.68 },
};

export const cardScenes: readonly string[] = Object.keys(cardCrops);

export const cardCrop = (key: string) => cardCrops[key] ?? { left: 0, top: 0, size: 1 };

/** A scene's card, in black and white with its red kept: `thumb` closes in on part of the view for lists, `sheet` is all of it for the Desk and share cards. */
export const stillPath = (key: string, size: "thumb" | "sheet") =>
  `/scene-difference/${key}/${size}.${size === "sheet" ? "png" : "webp"}`;
