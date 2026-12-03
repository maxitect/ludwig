"use client";

import { Component, useCallback, useEffect, useState, type ComponentType, type ReactNode, type RefObject } from "react";

/** Catches a scene that throws (a texture or sheet art that did not load) so the hero can bring the shelves back. */
export class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Whether this browser can draw WebGL at all, asked before the scene's chunk is fetched. */
function webgl() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}

/**
 * Fetches a scene's chunk once `hero` is displayed (CSS decides that), 250 ms after it first is, and only if WebGL
 * works and `skip` is false. A chunk that fails, or no WebGL, marks the scene failed.
 */
export function useLazyScene<P>(
  hero: RefObject<HTMLElement | null>,
  load: () => Promise<{ default: ComponentType<P> }>,
  skip: boolean,
) {
  const [Scene, setScene] = useState<ComponentType<P> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const node = hero.current;
    if (skip || Scene || failed || !node) return;
    let current = true;
    let timer = 0;
    const start = () => {
      if (!webgl()) {
        setFailed(true);
        return;
      }
      return load().then(
        (module) => {
          if (current) setScene(() => module.default);
        },
        () => {
          if (current) setFailed(true);
        },
      );
    };
    const check = () => {
      if (!timer && node.getClientRects().length > 0) {
        timer = window.setTimeout(start, 250);
      }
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
  const markFailed = useCallback(() => setFailed(true), []);
  return { Scene, failed, markFailed };
}
