"use client";

import { useFrame } from "@react-three/fiber";
import { SceneCanvas } from "@/components/three/scene-canvas";
import { useRef } from "react";
import { BasicShadowMap, type PerspectiveCamera } from "three";
import { usePalette } from "@/components/three/use-palette";
import { poseOfView } from "@/puzzles/scene-difference/derive";
import { aim } from "@/puzzles/scene-difference/live-canvas";
import type { Scene } from "@/puzzles/scene-difference/schema";
import { getScene } from "@/puzzles/scene-difference/scenes";
import { RENDER_WIDTH } from "@/puzzles/scene-difference/scenes/render-size";
import { rooms } from "@/puzzles/scene-difference/scenes/rooms";

/** Frames drawn before the shot counts as settled (the shadow map fills on the first). */
const SETTLE = 4;

function Shot({ scene, viewpoint }: { scene: Scene; viewpoint: Scene["viewpoints"][number] }) {
  const frames = useRef(0);
  useFrame((state) => {
    aim(state.camera as PerspectiveCamera, scene, poseOfView(viewpoint));
    frames.current += 1;
    if (frames.current === SETTLE) state.gl.domElement.dataset.rendered = "true";
  });
  return null;
}

/** One room from one viewpoint at device pixel ratio 1, at the size the static mode's renders are committed at. */
export default function RenderCanvas({ scene: key, viewpoint: viewpointKey, altered }: { scene: string; viewpoint: string; altered: boolean }) {
  const palette = usePalette();
  const scene = getScene(key);
  const viewpoint = scene?.viewpoints.find(({ key: candidate }) => candidate === viewpointKey);
  const Room = rooms[key];
  if (!scene || !viewpoint || !Room) return <p>Unknown scene or viewpoint.</p>;
  if (!palette) return null;
  const width = RENDER_WIDTH;
  const height = Math.round(RENDER_WIDTH / scene.aspect);
  return (
    <div style={{ width, height }}>
      <SceneCanvas
        flat
        dpr={1}
        shadows={{ type: BasicShadowMap }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        style={{ width, height }}
      >
        <Shot scene={scene} viewpoint={viewpoint} />
        <Room altered={altered} palette={palette} />
      </SceneCanvas>
    </div>
  );
}
