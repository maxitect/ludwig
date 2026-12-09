"use client";

import type { ReactNode } from "react";
import type { Palette } from "@/components/three/palette";
import { shadeOf } from "@/components/three/room";
import type { Box } from "../schema";

/** Where the key light shines from, in scene millimetres, towards the floor's origin: high, in front and a little right. */
const LIGHT = [800, 6000, 3000] as const;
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
 * A room's shell in scene millimetres: the floor, the back wall and the side walls of `bounds` (the front stays open to
 * the camera), the key light with its hard shadow, and the ambient light. Its children are the furniture.
 */
export function RoomShell({ bounds: { min, max }, palette, children }: { bounds: Box; palette: Palette; children: ReactNode }) {
  const width = max.x - min.x;
  const depth = max.z - min.z;
  const height = max.y - min.y;
  const middle = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
  const reach = Math.max(width, depth);
  return (
    <group>
      <color attach="background" args={[palette.room]} />
      <Surface position={[middle.x, min.y, middle.z]} rotation={[-Math.PI / 2, 0, 0]} size={[width, depth]} colour={palette.mat} palette={palette} />
      <Surface position={[middle.x, min.y + height / 2, min.z]} rotation={[0, 0, 0]} size={[width, height]} colour={palette.room} palette={palette} />
      <Surface position={[min.x, min.y + height / 2, middle.z]} rotation={[0, Math.PI / 2, 0]} size={[depth, height]} colour={palette.room} palette={palette} />
      <Surface position={[max.x, min.y + height / 2, middle.z]} rotation={[0, -Math.PI / 2, 0]} size={[depth, height]} colour={palette.room} palette={palette} />
      <directionalLight
        position={[...LIGHT]}
        intensity={2.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-reach / 2}
        shadow-camera-right={reach / 2}
        shadow-camera-top={reach / 2}
        shadow-camera-bottom={-reach / 2}
        shadow-camera-near={100}
        shadow-camera-far={20000}
        shadow-bias={-0.0005}
        shadow-normalBias={12}
      />
      <ambientLight intensity={0.95} />
      {children}
    </group>
  );
}
