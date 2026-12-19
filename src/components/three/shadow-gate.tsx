"use client";

import { useFrame } from "@react-three/fiber";
import { createContext, type ReactNode, useCallback, useContext, useRef } from "react";
import { Matrix4 } from "three";

const Dirty = createContext<(() => void) | null>(null);

/** Tells the gate that something other than the camera moved this frame, so the shadow map is redrawn. */
export function useShadowDirty() {
  const mark = useContext(Dirty);
  return mark ?? noop;
}

const noop = () => {};

/**
 * While mounted, the canvas draws nothing: a frame callback at priority 1 takes the render over and does not render.
 * A scene mounts it until its shaders are linked (`useWarmShaders`), so it is built while its art is drawn and its
 * first render waits for the warm-up and never links a program on the main thread (T291).
 */
export function HoldFrames() {
  useFrame(noop, 1);
  return null;
}

/**
 * Takes over the render (a frame callback at priority 1, after every other) and redraws the shadow map only on frames
 * where something but the camera moved: a frame in which only the camera moved (the easel's looks at its chest) reuses
 * the last shadow map, halving the draw calls of those frames. Anything that moves while the camera may also be moving
 * calls `useShadowDirty()`'s mark on each frame it moves. While `held` it draws nothing, as `HoldFrames`.
 */
export function ShadowGate({ held = false, children }: { held?: boolean; children: ReactNode }) {
  const dirty = useRef(true);
  const last = useRef<Matrix4 | null>(null);
  const mark = useCallback(() => {
    dirty.current = true;
  }, []);
  useFrame(({ gl, scene, camera }) => {
    if (held) return;
    camera.updateMatrixWorld();
    const still = last.current !== null && last.current.equals(camera.matrixWorld);
    if (last.current) last.current.copy(camera.matrixWorld);
    else last.current = camera.matrixWorld.clone();
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = still || dirty.current;
    dirty.current = false;
    gl.render(scene, camera);
  }, 1);
  return <Dirty.Provider value={mark}>{children}</Dirty.Provider>;
}
