"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { BasicShadowMap, type Camera } from "three";
import { AZIMUTH, ELEVATION } from "@/components/three/iso";
import type { Palette } from "@/components/three/palette";
import { Block } from "@/components/three/solid";

export const LIGHT = [-5, 9, -2.5] as const;
export const MAT = { width: 8.6, depth: 5.2, thickness: 0.12 } as const;

export function place(camera: Camera, azimuth = AZIMUTH) {
  camera.position.set(
    30 * Math.cos(ELEVATION) * Math.sin(azimuth),
    30 * Math.sin(ELEVATION),
    30 * Math.cos(ELEVATION) * Math.cos(azimuth),
  );
  camera.lookAt(0, 0.3, 0);
}

export const Zoom = createContext(100);

/** Screen pixels per world unit under the fitted camera, so a line can be given a width in pixels. */
export const useZoom = () => useContext(Zoom);

/** Frames the Desk's fixed iso camera to a world width and height, re-fitting when the canvas resizes. */
function Rig({ frame, children }: { frame: { width: number; height: number }; children: ReactNode }) {
  const get = useThree((state) => state.get);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const zoom = Math.min(size.width / frame.width, size.height / frame.height);
  useEffect(() => {
    const { camera } = get();
    camera.zoom = zoom;
    camera.near = 0.1;
    camera.far = 80;
    camera.updateProjectionMatrix();
    place(camera);
    invalidate();
  }, [get, zoom, invalidate]);
  return <Zoom value={zoom}>{children}</Zoom>;
}

/** The desk mat, the one hard-shadow light and the shadow-catching plane every spike scene shares. */
export function DeskBase({ palette, shadowY = 0.004 }: { palette: Palette; shadowY?: number }) {
  return (
    <>
      <directionalLight
        position={LIGHT}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0008}
        shadow-normalBias={0.02}
      />
      <ambientLight intensity={1.1} />
      <Block
        size={[MAT.width, MAT.thickness, MAT.depth]}
        colour={palette.mat}
        line={palette.edge}
        receive={false}
        position={[0, -MAT.thickness / 2, 0]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, shadowY, 0]} receiveShadow renderOrder={2}>
        <planeGeometry args={[MAT.width, MAT.depth]} />
        <shadowMaterial color={palette.cast} opacity={palette.castOpacity} />
      </mesh>
    </>
  );
}

export function SpikeCanvas({
  frame = { width: 10, height: 5.8 },
  children,
  ...rest
}: {
  frame?: { width: number; height: number };
  children: ReactNode;
  "aria-label"?: string;
  "aria-hidden"?: boolean | "true";
  className?: string;
  onPointerMissed?: () => void;
}) {
  return (
    <Canvas
      orthographic
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: BasicShadowMap }}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [10, 10, 10], zoom: 60 }}
      style={{ position: "absolute", inset: 0 }}
      raycaster={{ params: { Line: { threshold: 0.01 }, Points: { threshold: 0.01 }, Mesh: {}, LOD: {}, Sprite: {} } }}
      {...rest}
    >
      <Rig frame={frame}>{children}</Rig>
    </Canvas>
  );
}
