"use client";

import { Component, useCallback, useEffect, useState, type ComponentType, type ReactNode, type RefObject } from "react";

/** Catches a scene that throws (a texture or sheet art that did not load) so the hero can bring the shelves back. */
export class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn(`Desk: the scene failed (${error instanceof Error ? error.message : String(error)}); showing the shelves.`);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Whether this browser can draw WebGL 2, which three.js needs, asked before the scene's chunk is fetched. */
export function webgl2() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}

/** Why a scene gave way to the shelves, written to the hero's `data-desk-failed`. */
export type SceneFailure = "webgl2" | "chunk" | "scene" | "context-lost";

/**
 * Fetches a scene's chunk once `hero` is displayed (CSS decides that), 250 ms after it first is, and only if WebGL 2
 * works and `skip` is false. A chunk that fails, or no WebGL 2, marks the scene failed with the reason. WebGL 2 is
 * asked at once, so a fallback that lays out differently does so as the page hydrates, not under a first tap.
 */
export function useLazyScene<P>(
  hero: RefObject<HTMLElement | null>,
  load: () => Promise<{ default: ComponentType<P> }>,
  skip: boolean,
) {
  const [Scene, setScene] = useState<ComponentType<P> | null>(null);
  const [failed, setFailed] = useState<SceneFailure | null>(null);
  useEffect(() => {
    const node = hero.current;
    if (skip || Scene || failed || !node) return;
    let current = true;
    let timer = 0;
    const start = () =>
      load().then(
        (module) => {
          if (current) setScene(() => module.default);
        },
        () => {
          if (current) setFailed("chunk");
        },
      );
    const check = () => {
      if (timer || node.getClientRects().length === 0) return;
      if (!webgl2()) {
        setFailed("webgl2");
        return;
      }
      timer = window.setTimeout(start, 250);
    };
    const observer = new ResizeObserver(check);
    observer.observe(node);
    check();
    return () => {
      current = false;
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [hero, load, skip, Scene, failed]);
  const sceneFailed = useCallback(() => setFailed("scene"), []);
  const contextLost = useCallback(() => setFailed("context-lost"), []);
  return { Scene, failed, sceneFailed, contextLost };
}
