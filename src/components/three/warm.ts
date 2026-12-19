"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

/**
 * Once `ready` (the scene's first frame is up), compiles every material in the scene, hidden ones included (the
 * Casebook's turning leaf), with `compileAsync`, so no shader is compiled on the frame an interaction first draws it.
 * Where the browser has `KHR_parallel_shader_compile` the driver compiles off the main thread.
 */
export function useWarmShaders(ready: boolean) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const warmed = useRef(false);
  useEffect(() => {
    if (!ready || warmed.current) return;
    warmed.current = true;
    gl.compileAsync(scene, camera).catch(() => {});
  }, [ready, gl, scene, camera]);
}
