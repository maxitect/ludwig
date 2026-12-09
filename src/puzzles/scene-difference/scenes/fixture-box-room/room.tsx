"use client";

import type { Palette } from "@/components/three/palette";
import { Block } from "@/components/three/solid";
import type { Box } from "../../schema";
import { RoomShell } from "../room-shell";
import { scene } from "./scene";

const sizeOf = ({ min, max }: Box) => [max.x - min.x, max.y - min.y, max.z - min.z] as const;
const centreOf = ({ min, max }: Box) => [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2] as const;

/** The things cast shadows but take none: on a box the hard shadow map breaks up along the faces turned from the light. */
function Thing({ box, colour, palette }: { box: Box; colour: Palette["mat"]; palette: Palette }) {
  return <Block size={sizeOf(box)} position={centreOf(box)} colour={colour} line={palette.line} receive={false} />;
}

/**
 * The test room in scene millimetres, original or altered. Every box comes from `scene.ts`, so the drawing and the data
 * cannot disagree on where a change is; only the colours are chosen here.
 */
export function Room({ altered, palette }: { altered: boolean; palette: Palette }) {
  const colourOf: Record<string, Palette["mat"]> = {
    cabinet: palette.sheetShade,
    table: palette.sheet,
    shelf: palette.sheetShade,
    crate: palette.sheet,
    post: palette.sheetShade,
    box: altered ? palette.sheetShade : palette.red,
  };
  return (
    <RoomShell bounds={scene.bounds} palette={palette}>
      {scene.fixtures.map(({ key, box }) => (
        <Thing key={key} box={box} colour={colourOf[key]} palette={palette} />
      ))}
      {scene.changes.map(({ key, before, after }) => {
        const box = altered ? after : before;
        return box && <Thing key={key} box={box} colour={colourOf[key]} palette={palette} />;
      })}
    </RoomShell>
  );
}
