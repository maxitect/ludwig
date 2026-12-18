"use client";

import { Component, useCallback, useEffect, useState, type ComponentType, type ReactNode, type RefObject } from "react";
import { preload } from "react-dom";
import { DESK_SHAPE } from "@/config/desk-shape";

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

/**
 * Whether the hero for `shape` shows (the `scene:` and `board:` variants in `globals.css`), read before it hydrates:
 * the shape, motion, the account's settings, and no failed scene.
 */
export function heroShows(shape: keyof typeof DESK_SHAPE) {
  const root = document.documentElement;
  return (
    matchMedia(`${DESK_SHAPE[shape]} and (prefers-reduced-motion: no-preference)`).matches &&
    !root.hasAttribute("data-reduce-motion") &&
    !root.hasAttribute("data-flat-desk") &&
    !document.querySelector("[data-desk-failed]")
  );
}

/** What a scene's preloader (`next/dynamic` in a hero) renders: nothing. */
export const Nothing = () => null;

/** Why a scene gave way to the shelves, written to the hero's `data-desk-failed`. */
export type SceneFailure = "webgl2" | "chunk" | "scene" | "context-lost" | "timeout";

/** How long a hero holds for its scene's first frame, while the page is shown, before it gives way to the shelves. */
export const SCENE_LIMIT_MS = 8_000;

/**
 * Fetches a scene's chunk as soon as `hero` is displayed (CSS decides that), from hydration, and only if WebGL 2 works
 * and `skip` is false, with the images the scene draws (`images`) beside it. A chunk that fails, or no WebGL 2, marks
 * the scene failed with the reason. With `ready` given, a scene that has not drawn its first frame `SCENE_LIMIT_MS`
 * after the hero is displayed (counted while the page is shown: a background tab draws nothing) is marked failed too
 * (`timeout`).
 */
export function useLazyScene<P>(
  hero: RefObject<HTMLElement | null>,
  load: () => Promise<{ default: ComponentType<P> }>,
  skip: boolean,
  { ready, images = [] }: { ready?: boolean; images?: readonly string[] } = {},
) {
  const [Scene, setScene] = useState<ComponentType<P> | null>(null);
  const [failed, setFailed] = useState<SceneFailure | null>(null);
  const [expected, setExpected] = useState(false);
  useEffect(() => {
    const node = hero.current;
    if (skip || Scene || failed || !node) return;
    let current = true;
    let started = false;
    const check = () => {
      if (started || node.getClientRects().length === 0) return;
      started = true;
      if (!webgl2()) {
        setFailed("webgl2");
        return;
      }
      setExpected(true);
      for (const href of images) preload(href, { as: "image", crossOrigin: "anonymous" });
      load().then(
        (module) => {
          if (current) setScene(() => module.default);
        },
        () => {
          if (current) setFailed("chunk");
        },
      );
    };
    const observer = new ResizeObserver(check);
    observer.observe(node);
    check();
    return () => {
      current = false;
      observer.disconnect();
    };
  }, [hero, load, skip, Scene, failed, images]);
  const waiting = ready === false && expected && !skip && !failed;
  useEffect(() => {
    if (!waiting) return;
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(() => setFailed("timeout"), SCENE_LIMIT_MS);
    };
    arm();
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", arm);
    };
  }, [waiting]);
  const sceneFailed = useCallback(() => setFailed("scene"), []);
  const contextLost = useCallback(() => setFailed("context-lost"), []);
  return { Scene, failed, sceneFailed, contextLost };
}
