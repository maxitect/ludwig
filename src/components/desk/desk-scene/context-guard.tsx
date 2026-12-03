"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

/** How long a lost context has to come back before the shelves do. */
const RESTORE_MS = 4000;
/** The loss that gives up on the scene for the rest of the visit, however quickly the context returns. */
const MAX_LOSSES = 3;

/**
 * Keeps a scene through a lost WebGL context. three.js's renderer asks for it back and, when it returns, uploads every
 * texture, buffer and render target again from what it still holds (the wood image, the rasterised sheet canvases);
 * this redraws the frame on demand. `onLost` brings the shelves back when the context is not restored within
 * `RESTORE_MS`, or is lost a third time in one visit.
 */
export function ContextGuard({ onLost }: { onLost: () => void }) {
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    let losses = 0;
    let timer = 0;
    const giveUp = (reason: string) => {
      console.warn(`Desk: WebGL context ${reason}; showing the shelves.`);
      onLost();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      losses += 1;
      if (losses === 1) {
        const message = (event as WebGLContextEvent).statusMessage;
        console.warn(`Desk: WebGL context lost${message ? ` (${message})` : ""}; waiting for it to come back.`);
      }
      if (losses >= MAX_LOSSES) {
        giveUp(`lost ${losses} times`);
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => giveUp(`not restored within ${RESTORE_MS / 1000} s`), RESTORE_MS);
    };
    const restored = () => {
      window.clearTimeout(timer);
      invalidate();
    };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      window.clearTimeout(timer);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, [canvas, invalidate, onLost]);
  return null;
}
