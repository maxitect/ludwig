"use client";

import { Component, useCallback, useEffect, useState, type ComponentType, type ReactNode, type RefObject } from "react";
import { deviceTier } from "@/utils/device-tier";
import { imageBitmap } from "@/utils/image-bitmap";
import { FLAT_DESK_ATTRIBUTE, flatDeskChoice } from "@/utils/flat-desk";
import { REDUCE_MOTION_ATTRIBUTE } from "@/utils/reduce-motion";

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

const NO_IMAGES: readonly string[] = [];

let canWebgl2: boolean | undefined;

/** Whether this browser can draw WebGL 2, which three.js needs, asked once a page before the scene's chunk is fetched. */
export function webgl2() {
  if (canWebgl2 === undefined) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    canWebgl2 = context !== null;
  }
  return canWebgl2;
}

/**
 * Starts a Desk hero's scene chunk, and the images it draws, before hydration reaches the hero (T291; `SceneStart`), only
 * where `useLazyScene` would fetch it, read from what is known before the hero renders: the hero's server-rendered
 * element (`hero`, a selector) is in the page, the hero's CSS conditions hold (`shape`, the `DESK_SHAPE` query of its
 * `scene:` or `board:` variant, with motion allowed by the OS and the account and no plain view), then the device's
 * verdict (`deviceTier`, which may turn the plain view on), then WebGL 2. Its images are fetched and decoded beside it
 * (`imageBitmap`). Anything it misses the hook still asks for.
 */
export function startScene(hero: string, shape: string, load: () => Promise<unknown>, images: readonly string[] = NO_IMAGES) {
  if (typeof window === "undefined" || !document.querySelector(hero)) return;
  const root = document.documentElement;
  const shown = () =>
    matchMedia(`${shape} and (prefers-reduced-motion: no-preference)`).matches &&
    !root.hasAttribute(REDUCE_MOTION_ATTRIBUTE) &&
    !root.hasAttribute(FLAT_DESK_ATTRIBUTE);
  if (!shown()) return;
  if (flatDeskChoice() === null && deviceTier() === "weak") return;
  if (!shown() || !webgl2()) return;
  for (const href of images) void imageBitmap(href).catch(() => {});
  load().catch(() => {});
}

/** Why a scene gave way to the shelves, written to the hero's `data-desk-failed`. */
export type SceneFailure = "webgl2" | "chunk" | "scene" | "context-lost" | "timeout";

/** How long a hero holds for its scene's first frame, while the page is shown, before it gives way to the shelves. */
export const SCENE_LIMIT_MS = 8_000;

/**
 * Fetches a scene's chunk as soon as `hero` is displayed (CSS decides that), from hydration, and only if WebGL 2 works
 * and `skip` is false, with the images the scene draws (`images`, fetched and decoded by `imageBitmap`) beside it. With
 * `plainOnWeak` (the Desk's heroes, T290), a player who never chose a view, on a device that would draw the scene badly
 * (`deviceTier`), is moved to the plain view instead, before the chunk is asked for. A chunk that fails, or no WebGL 2,
 * marks the scene failed with the reason. With `ready` given, a scene that has not drawn its first frame
 * `SCENE_LIMIT_MS` after the hero is displayed (counted while the page is shown: a background tab draws nothing) is
 * marked failed too (`timeout`).
 */
export function useLazyScene<P>(
  hero: RefObject<HTMLElement | null>,
  load: () => Promise<{ default: ComponentType<P> }>,
  skip: boolean,
  { ready, images = NO_IMAGES, plainOnWeak = false }: { ready?: boolean; images?: readonly string[]; plainOnWeak?: boolean } = {},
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
      if (plainOnWeak && flatDeskChoice() === null && deviceTier() === "weak") return;
      if (!webgl2()) {
        setFailed("webgl2");
        return;
      }
      setExpected(true);
      for (const href of images) void imageBitmap(href).catch(() => {});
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
  }, [hero, load, skip, Scene, failed, images, plainOnWeak]);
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
