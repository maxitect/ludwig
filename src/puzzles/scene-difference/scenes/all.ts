import type { Scene } from "../schema";
import { sceneOf } from "../plan";
import { modelled } from "./index";
import { plans } from "./plans";

/**
 * Every scene by key, the generated rooms' among them. For the server and the scripts: nothing the page's JavaScript
 * reaches may import this or `plans.ts`, or every room would be sent to every player.
 */
export const scenes: Readonly<Record<string, Scene>> = {
  ...modelled,
  ...Object.fromEntries(Object.entries(plans).map(([key, plan]) => [key, sceneOf(plan)])),
};

export const getScene = (key: string) => (Object.hasOwn(scenes, key) ? scenes[key] : undefined);

/**
 * The scenes with a still for their card, every one a published puzzle uses, and the part of the opening view its `thumb`
 * shows, in shares of the render (the same share both ways keeps the aspect). `scripts/dev/make-og.ts` makes the stills.
 */
const cardCrops: Readonly<Record<string, { left: number; top: number; size: number }>> = {
  "room-12": { left: 0.165, top: 0.19, size: 0.68 },
  "hotel-bedroom-47": { left: 0.13, top: 0.2, size: 0.7 },
  "dining-room-110": { left: 0.22, top: 0.22, size: 0.7 },
  "study-32": { left: 0.03, top: 0.2, size: 0.72 },
  "parlour-41": { left: 0.13, top: 0.19, size: 0.72 },
  "dining-room-174": { left: 0.2, top: 0.21, size: 0.7 },
  "hotel-bedroom-119": { left: 0.1, top: 0.18, size: 0.72 },
  "study-1950": { left: 0.16, top: 0.2, size: 0.72 },
  "parlour-131": { left: 0.12, top: 0.19, size: 0.72 },
};

export const cardScenes: readonly string[] = Object.keys(cardCrops);

export const cardCrop = (key: string) => cardCrops[key] ?? { left: 0, top: 0, size: 1 };
