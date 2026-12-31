import type { Payload, Scene } from "../schema";
import { sceneOf } from "../plan";
import { scene as fixtureBoxRoom } from "./fixture-box-room/scene";
import { scene as room12 } from "./room-12/scene";

/**
 * The scenes modelled by hand, by key. Each one's drawing is `scenes/<key>/room.tsx` (registered in `rooms.ts`), and its
 * committed renders are in `public/scene-difference/<key>/` (`pnpm scenes:render`). A generated room has a plan instead,
 * which the page gets in its payload: `all.ts` holds every plan, for the server and the scripts alone.
 */
export const modelled: Readonly<Record<string, Scene>> = {
  "fixture-box-room": fixtureBoxRoom,
  "room-12": room12,
};

/** A puzzle's scene from its payload: derived from the plan it brings, or modelled by hand. */
export function sceneFor({ sceneKey, plan }: Pick<Payload, "sceneKey" | "plan">): Scene | undefined {
  if (plan) return sceneOf(plan);
  return Object.hasOwn(modelled, sceneKey) ? modelled[sceneKey] : undefined;
}

export type Theme = "paper" | "ink";
export type Version = "original" | "altered";

export const renderPath = (key: string, viewpoint: string, theme: Theme, version: Version) =>
  `/scene-difference/${key}/${viewpoint}-${theme}-${version}.webp`;

/** A scene's card, in black and white with its red kept: `thumb` closes in on part of the view for lists, `sheet` is all of it for the Desk and share cards. */
export const stillPath = (key: string, size: "thumb" | "sheet") =>
  `/scene-difference/${key}/${size}.${size === "sheet" ? "png" : "webp"}`;
