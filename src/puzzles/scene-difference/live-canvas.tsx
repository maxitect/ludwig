"use client";

import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { SceneCanvas } from "@/components/three/scene-canvas";
import { Fragment, type RefObject, useEffect, useMemo } from "react";
import { BasicShadowMap, BoxGeometry, type PerspectiveCamera, Scene as ThreeScene } from "three";
import { ContextGuard } from "@/components/desk/desk-scene/context-guard";
import type { Palette } from "@/components/three/palette";
import { usePalette } from "@/components/three/use-palette";
import { poseOf, type Pose } from "./derive";
import type { Box, Camera, Plan, Scene } from "./schema";
import { PlanRoom } from "./kit/plan-room";
import { rooms } from "./scenes/rooms";

/** Near and far planes in scene millimetres. */
const NEAR = 10;
const FAR = 30000;

/** Points a three.js camera as `derive.ts` projects: the same position, axes, field of view and aspect. */
export function aim(camera: PerspectiveCamera, scene: Scene, pose: Pose) {
  camera.fov = scene.fov;
  camera.aspect = scene.aspect;
  camera.near = NEAR;
  camera.far = FAR;
  camera.up.set(0, 1, 0);
  camera.position.set(pose.position.x, pose.position.y, pose.position.z);
  camera.lookAt(
    pose.position.x + pose.forward.x,
    pose.position.y + pose.forward.y,
    pose.position.z + pose.forward.z,
  );
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/** A found region's edges in red, drawn over everything so it shows through what stands in front. */
function FoundMark({ region, palette }: { region: Box; palette: Palette }) {
  const { min, max } = region;
  const geometry = useMemo(
    () => new BoxGeometry(max.x - min.x, max.y - min.y, max.z - min.z),
    [min.x, min.y, min.z, max.x, max.y, max.z],
  );
  return (
    <lineSegments position={[(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2]} renderOrder={10}>
      <edgesGeometry args={[geometry]} />
      <lineBasicMaterial color={palette.red} depthTest={false} />
    </lineSegments>
  );
}

/**
 * Both rooms in one WebGL context: each is its own three.js scene, drawn by the one camera into the scissored viewport
 * of its pane (`panes`, the two pane elements the canvas lies under), so the panes can never fall out of step.
 */
function TwoRooms({
  scene,
  sceneKey,
  plan,
  camera,
  panes,
  found,
  palette,
  onFrame,
}: {
  scene: Scene;
  sceneKey: string;
  plan?: Plan;
  camera: Camera;
  panes: RefObject<(HTMLElement | null)[]>;
  found: readonly Box[];
  palette: Palette;
  onFrame: () => void;
}) {
  const Room = rooms[sceneKey];
  const pair = useMemo(() => [new ThreeScene(), new ThreeScene()] as const, []);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => invalidate(), [camera, found, palette, invalidate]);
  useEffect(() => {
    const observer = new ResizeObserver(() => invalidate());
    for (const pane of panes.current) if (pane) observer.observe(pane);
    return () => observer.disconnect();
  }, [panes, invalidate]);
  useFrame((state) => {
    const { gl } = state;
    aim(state.camera as PerspectiveCamera, scene, poseOf(scene, camera));
    const canvas = gl.domElement.getBoundingClientRect();
    gl.setScissorTest(false);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.setScissorTest(true);
    panes.current.forEach((pane, i) => {
      if (!pane) return;
      const box = pane.getBoundingClientRect();
      const x = box.left + pane.clientLeft - canvas.left;
      const top = box.top + pane.clientTop - canvas.top;
      const width = pane.clientWidth;
      const height = pane.clientHeight;
      const y = canvas.height - top - height;
      gl.setViewport(x, y, width, height);
      gl.setScissor(x, y, width, height);
      gl.render(pair[i], state.camera);
    });
    gl.setScissorTest(false);
    gl.domElement.dataset.triangles = String(gl.info.render.triangles);
    gl.domElement.dataset.calls = String(gl.info.render.calls);
    gl.info.reset();
    onFrame();
  }, 1);
  return pair.map((room, i) => (
    <Fragment key={i}>
      {createPortal(
        <>
          {plan ? <PlanRoom plan={plan} altered={i === 1} palette={palette} /> : <Room altered={i === 1} palette={palette} />}
          {found.map((region, j) => (
            <FoundMark key={j} region={region} palette={palette} />
          ))}
        </>,
        room,
      )}
    </Fragment>
  ));
}

/** The live mode's canvas: one context, both rooms. It loses its context to `onLost`, which brings the static mode. */
export default function LiveCanvas({
  scene,
  sceneKey,
  plan,
  camera,
  panes,
  found,
  onLost,
  onFrame,
}: {
  scene: Scene;
  sceneKey: string;
  /** The room's plan, for a generated one: any other is modelled by hand and drawn by its key. */
  plan?: Plan;
  camera: Camera;
  panes: RefObject<(HTMLElement | null)[]>;
  found: readonly Box[];
  onLost: () => void;
  onFrame: () => void;
}) {
  const palette = usePalette();
  if (!palette || (!plan && !rooms[sceneKey])) return null;
  return (
    <SceneCanvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: BasicShadowMap }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.info.autoReset = false;
      }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      aria-hidden="true"
    >
      <ContextGuard onLost={onLost} />
      <TwoRooms
        scene={scene}
        sceneKey={sceneKey}
        plan={plan}
        camera={camera}
        panes={panes}
        found={found}
        palette={palette}
        onFrame={onFrame}
      />
    </SceneCanvas>
  );
}
