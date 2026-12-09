"use client";

import type { ReactNode } from "react";
import type { Palette } from "@/components/three/palette";
import { shadeOf } from "@/components/three/room";
import type { Box } from "../schema";

/** Where the key light shines from, in scene millimetres, towards the floor's origin: high, in front and a little right. */
const LIGHT = [800, 6000, 3000] as const;
type Light = readonly [number, number, number];
/** The room's cast is a share of the cast colour, as on the Desk (`room.tsx`). */
const CAST = 0.45;

function Surface({ position, rotation, size, colour, palette }: {
  position: readonly [number, number, number];
  rotation: readonly [number, number, number];
  size: readonly [number, number];
  colour: Palette["mat"];
  palette: Palette;
}) {
  const shade = shadeOf(palette);
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial color={colour} />
      </mesh>
      <mesh position={[0, 0, 1]} receiveShadow>
        <planeGeometry args={size} />
        <shadowMaterial color={shade.colour} opacity={shade.opacity * CAST} />
      </mesh>
    </group>
  );
}

/**
 * The shadow camera's left, right, bottom and top that just hold `volume`, seen from the key light looking at the
 * origin: its corners on the light's right and up axes. One shadow map spread over less room has finer texels.
 */
function shadowFrame({ min, max }: Box, light: Light) {
  const length = Math.hypot(...light);
  const forward = light.map((value) => -value / length);
  const across = Math.hypot(forward[2], forward[0]);
  const right = [-forward[2] / across, 0, forward[0] / across];
  const up = [
    right[1] * forward[2] - right[2] * forward[1],
    right[2] * forward[0] - right[0] * forward[2],
    right[0] * forward[1] - right[1] * forward[0],
  ];
  const xs: number[] = [];
  const ys: number[] = [];
  for (const x of [min.x, max.x]) {
    for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) {
        xs.push(x * right[0] + y * right[1] + z * right[2]);
        ys.push(x * up[0] + y * up[1] + z * up[2]);
      }
    }
  }
  return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) };
}

/**
 * A room's shell in scene millimetres: the floor, the back wall and the side walls of `bounds` (the front stays open to
 * the camera), the key light (from `light` towards the origin) with its hard shadow, and the ambient light. Its children
 * are the furniture. The shadow covers `castVolume` if given (the furnished part of the room), otherwise a square as
 * wide as the room. A room that draws its own floor and walls (textured, with a window cut through) passes
 * `surfaces={false}`, and `keyLight` and `ambient` set the two lights' strength.
 */
export function RoomShell({
  bounds,
  palette,
  light = LIGHT,
  castVolume,
  surfaces = true,
  keyLight = 2.3,
  ambient = 0.95,
  children,
}: {
  bounds: Box;
  palette: Palette;
  light?: Light;
  castVolume?: Box;
  surfaces?: boolean;
  keyLight?: number;
  ambient?: number;
  children: ReactNode;
}) {
  const { min, max } = bounds;
  const width = max.x - min.x;
  const depth = max.z - min.z;
  const height = max.y - min.y;
  const middle = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
  const reach = Math.max(width, depth) / 2;
  const frame = castVolume ? shadowFrame(castVolume, light) : { left: -reach, right: reach, bottom: -reach, top: reach };
  return (
    <group>
      <color attach="background" args={[palette.room]} />
      {surfaces && (
        <>
          <Surface position={[middle.x, min.y, middle.z]} rotation={[-Math.PI / 2, 0, 0]} size={[width, depth]} colour={palette.mat} palette={palette} />
          <Surface position={[middle.x, min.y + height / 2, min.z]} rotation={[0, 0, 0]} size={[width, height]} colour={palette.room} palette={palette} />
          <Surface position={[min.x, min.y + height / 2, middle.z]} rotation={[0, Math.PI / 2, 0]} size={[depth, height]} colour={palette.room} palette={palette} />
          <Surface position={[max.x, min.y + height / 2, middle.z]} rotation={[0, -Math.PI / 2, 0]} size={[depth, height]} colour={palette.room} palette={palette} />
        </>
      )}
      <directionalLight
        position={[...light]}
        intensity={keyLight}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={frame.left}
        shadow-camera-right={frame.right}
        shadow-camera-top={frame.top}
        shadow-camera-bottom={frame.bottom}
        shadow-camera-near={100}
        shadow-camera-far={20000}
        shadow-bias={-0.0005}
        shadow-normalBias={12}
      />
      <ambientLight intensity={ambient} />
      {children}
    </group>
  );
}
