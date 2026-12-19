"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import type { Texture } from "three";
import { isInk, type Palette } from "./palette";
import { unlit } from "./props";
import { Block } from "./solid";
import { endGrain, loadWood, type Species, type Treatment, woodMaterials } from "./wood";

/**
 * The room's cast is a share of the cast colour: at full strength the desk's shadow is a slab that outweighs the desk.
 * Still hard-edged.
 */
const FLOOR_CAST = 0.45;
const SKIRTING = 0.075;

/** The colour a shadow takes on a surface: `--cast` on Paper; on Ink `--cast` is light, so a shadow there is ink. */
export function shadeOf(palette: Palette) {
  return isInk(palette) ? { colour: palette.line, opacity: 0.55 } : { colour: palette.cast, opacity: palette.castOpacity };
}

function Catcher({ palette, scale = 1 }: { palette: Palette; scale?: number }) {
  const shade = shadeOf(palette);
  return <shadowMaterial color={shade.colour} opacity={shade.opacity * scale} />;
}

/** The plain room: floor and wall in the house palette, a skirting board, and shadow catchers. */
export function Room({ palette, wall = -0.62 }: { palette: Palette; wall?: number }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, wall + 6]}>
        <planeGeometry args={[16, 12]} onUpdate={unlit} />
        <meshBasicMaterial color={palette.mat} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0005, wall + 6]} receiveShadow>
        <planeGeometry args={[16, 12]} />
        <Catcher palette={palette} scale={FLOOR_CAST} />
      </mesh>
      <mesh position={[0, 3, wall]}>
        <planeGeometry args={[16, 6]} onUpdate={unlit} />
        <meshBasicMaterial color={palette.room} />
      </mesh>
      <mesh position={[0, 3, wall + 0.0005]} receiveShadow>
        <planeGeometry args={[16, 6]} />
        <Catcher palette={palette} scale={FLOOR_CAST} />
      </mesh>
      <Block size={[16, SKIRTING, 0.014]} colour={palette.room} line={palette.edge} receive={false} position={[0, SKIRTING / 2, wall + 0.007]} />
      <mesh position={[0, SKIRTING / 2, wall + 0.0145]} receiveShadow>
        <planeGeometry args={[16, SKIRTING]} />
        <Catcher palette={palette} scale={FLOOR_CAST} />
      </mesh>
    </group>
  );
}

/** Where the key light shines from, towards the origin. */
export const KEY_LIGHT = [0, 2.5, 1.3] as const;

/** The key light: high and straight in front, so the desk's planes read top, front, side and its shadow falls behind it. */
export function KeyLight({ soft = false }: { soft?: boolean }) {
  return (
    <>
      <directionalLight
        position={[...KEY_LIGHT]}
        intensity={soft ? 2.1 : 2.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-1.1}
        shadow-camera-right={1.1}
        shadow-camera-top={1.1}
        shadow-camera-bottom={-1.1}
        shadow-camera-near={0.5}
        shadow-camera-far={6}
        shadow-bias={-0.0005}
        shadow-normalBias={0.001}
      />
      <ambientLight intensity={soft ? 1.15 : 0.95} />
    </>
  );
}

/**
 * Loads a species, builds its end grain and the two materials for a treatment, and sets the GPU's best anisotropy.
 * A texture that does not load is thrown to the scene's error boundary, so the page's fallback shows.
 */
export function useWood(species: Species, treatment: Treatment = "toon", ink = false) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const [maps, setMaps] = useState<{ species: Species; long: Texture; end: Texture } | null>(null);
  const [failure, setFailure] = useState<Error | null>(null);
  if (failure) throw failure;
  useEffect(() => {
    let live = true;
    loadWood(species).then(
      (long) => {
        if (!live) return;
        long.anisotropy = gl.capabilities.getMaxAnisotropy();
        const end = endGrain(long);
        setMaps({ species, long, end });
      },
      (error: Error) => {
        if (live) setFailure(error);
      },
    );
    return () => {
      live = false;
    };
  }, [species, gl]);
  useEffect(() => () => maps?.end.dispose(), [maps]);
  const materials = useMemo(() => (maps ? woodMaterials(maps.long, maps.end, treatment, ink) : null), [maps, treatment, ink]);
  useEffect(() => {
    invalidate();
    return () => materials?.forEach((material) => material.dispose());
  }, [materials, invalidate]);
  return materials;
}
