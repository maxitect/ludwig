"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";

/**
 * Once `ready` (everything the first frame shows is built), compiles every material in the scene, hidden ones included
 * (the Casebook's turning leaf), with `compileAsync`, and returns true when they are linked: a scene that waits for it
 * before its first frame compiles no shader after, so no interaction ever waits on one. Where the browser has
 * `KHR_parallel_shader_compile` the driver links them off the main thread, side by side.
 */
export function useWarmShaders(ready: boolean) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    if (!ready || warm) return;
    let live = true;
    gl.compileAsync(scene, camera)
      .catch(() => {})
      .finally(() => {
        if (live) setWarm(true);
      });
    return () => {
      live = false;
    };
  }, [ready, warm, gl, scene, camera]);
  return warm;
}
