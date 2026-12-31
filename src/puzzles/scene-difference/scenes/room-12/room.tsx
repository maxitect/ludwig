"use client";

import { useMemo } from "react";
import type { Palette } from "@/components/three/palette";
import { type Furnishing, type Glow, KitRoom } from "../../kit/kit-room";
import { CATCHERS, changedPieces, fixedPieces, GLOWS, quietPieces, shellPieces } from "./model";
import { scene } from "./scene";

/** What the key light's shadow has to cover: the furnished back half of the room, up to the datum band. */
const FURNISHED = { min: { x: -2700, y: 0, z: -2400 }, max: { x: 2700, y: 2100, z: 700 } };
const LIGHTS: readonly Glow[] = [
  { kind: "lamp", at: GLOWS.lamp },
  { kind: "small-lamp", at: GLOWS.bedside },
  { kind: "fire", at: GLOWS.fire },
];

/**
 * Room 12 in scene millimetres, as the night porter saw it at ten or as it was found in the morning, furnished from the
 * kit; each change is placed from `scene.ts`.
 */
export function Room({ altered, palette }: { altered: boolean; palette: Palette }) {
  const fixed = useMemo(() => fixedPieces(), []);
  const quiet = useMemo(() => [...shellPieces(), ...quietPieces()], []);
  const changed = useMemo(() => Object.values(changedPieces(altered)).flat(), [altered]);
  const furnishing = useMemo<Furnishing>(() => ({ quiet, fixed, changed, catchers: CATCHERS, glows: LIGHTS }), [quiet, fixed, changed]);
  return <KitRoom bounds={scene.bounds} furnished={FURNISHED} furnishing={furnishing} palette={palette} />;
}
