"use client";

import { useFrame } from "@react-three/fiber";
import { SceneCanvas } from "@/components/three/scene-canvas";
import { useMemo, useRef } from "react";
import { BasicShadowMap, type PerspectiveCamera } from "three";
import { usePalette } from "@/components/three/use-palette";
import { poseOfView } from "@/puzzles/scene-difference/derive";
import { aim } from "@/puzzles/scene-difference/live-canvas";
import { PlanRoom } from "@/puzzles/scene-difference/kit/plan-room";
import { sceneOf } from "@/puzzles/scene-difference/plan";
import type { Plan, Scene } from "@/puzzles/scene-difference/schema";
import { getScene } from "@/puzzles/scene-difference/scenes";
import { RENDER_WIDTH } from "@/puzzles/scene-difference/scenes/render-size";
import { rooms } from "@/puzzles/scene-difference/scenes/rooms";

/** Frames drawn before the shot counts as settled (the shadow map fills on the first). */
const SETTLE = 4;

/** Marks the canvas with the shot's number once it has settled, so a script knows which one it is looking at. */
function Shot({ scene, viewpoint, id }: { scene: Scene; viewpoint: Scene["viewpoints"][number]; id: number }) {
  const frames = useRef(0);
  useFrame((state) => {
    aim(state.camera as PerspectiveCamera, scene, poseOfView(viewpoint));
    frames.current += 1;
    if (frames.current !== SETTLE) return;
    state.gl.domElement.dataset.rendered = "true";
    state.gl.domElement.dataset.shot = String(id);
  });
  return null;
}

export type RenderShot = {
  id: number;
  /** A registered scene's key, or a plan of its own that no puzzle uses yet (`gen-scene`). */
  scene: string | Plan;
  viewpoint: string;
  altered: boolean;
};

/** One room from one viewpoint at device pixel ratio 1, at the size the static mode's renders are committed at. */
export default function RenderCanvas({ id, scene: source, viewpoint: viewpointKey, altered }: RenderShot) {
  const palette = usePalette();
  const scene = useMemo(() => (typeof source === "string" ? getScene(source) : sceneOf(source)), [source]);
  const viewpoint = scene?.viewpoints.find(({ key: candidate }) => candidate === viewpointKey);
  const Room = typeof source === "string" ? rooms[source] : null;
  if (!scene || !viewpoint || (typeof source === "string" && !Room)) return <p>Unknown scene or viewpoint.</p>;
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
        <Shot key={id} id={id} scene={scene} viewpoint={viewpoint} />
        {Room ? <Room altered={altered} palette={palette} /> : <PlanRoom plan={source as Plan} altered={altered} palette={palette} />}
      </SceneCanvas>
    </div>
  );
}
