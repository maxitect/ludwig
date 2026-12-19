"use client";

import { type CanvasProps, createRoot, events as pointerEvents, extend, type ReconcilerRoot, type RootState } from "@react-three/fiber";
import { FiberProvider, traverseFiber, useActivityBridge, useContextBridge, useFiber } from "its-fine";
import { Component, Fragment, type ReactNode, StrictMode, Suspense, useCallback, useEffect, useInsertionEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import useMeasure from "react-use-measure";
import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  PointLight,
  ShadowMaterial,
} from "three";

/**
 * The three.js classes the scenes write as JSX, and no others. `<Canvas>` registers the whole `THREE` namespace, which keeps
 * all of three.js in the bundle; a root that registers only these lets the build drop what no scene uses (T291).
 */
extend({
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  PointLight,
  ShadowMaterial,
});

export type SceneCanvasProps = Omit<CanvasProps, "ref" | "fallback" | "resize" | "eventSource" | "eventPrefix">;

/** Context, StrictMode and Activity visibility from the page's tree into the scene's, as `<Canvas>` bridges them. */
function useBridge() {
  const fiber = useFiber();
  const ContextBridge = useContextBridge();
  const ActivityBridge = useActivityBridge();
  return useMemo(
    () =>
      function Bridge({ children }: { children: ReactNode }) {
        const Root = traverseFiber(fiber, true, (node) => node.type === StrictMode) ? StrictMode : Fragment;
        return (
          <Root>
            <ActivityBridge>
              <ContextBridge>{children}</ContextBridge>
            </ActivityBridge>
          </Root>
        );
      },
    [fiber, ContextBridge, ActivityBridge],
  );
}

class Boundary extends Component<{ set: (error: unknown) => void; children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError = () => ({ error: true });
  componentDidCatch(error: unknown) {
    this.props.set(error);
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

function Block({ set }: { set: (block: Promise<never> | false) => void }) {
  useLayoutEffect(() => {
    set(new Promise<never>(() => null));
    return () => set(false);
  }, [set]);
  return null;
}

function SceneCanvasImpl({
  children,
  style,
  gl,
  shadows,
  linear,
  flat,
  legacy,
  orthographic,
  frameloop,
  dpr,
  performance,
  raycaster,
  camera,
  scene,
  events = pointerEvents,
  onPointerMissed,
  onCreated,
  ...props
}: SceneCanvasProps) {
  const Bridge = useBridge();
  const [containerRef, containerRect] = useMeasure({ scroll: true, debounce: { scroll: 50, resize: 0 } });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const divRef = useRef<HTMLDivElement>(null);
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null);
  const rootState = useRef<RootState | null>(null);
  const missed = useRef(onPointerMissed);
  useLayoutEffect(() => void (missed.current = onPointerMissed), [onPointerMissed]);
  const pointerMissed = useCallback((event: MouseEvent) => missed.current?.(event), []);
  const [block, setBlock] = useState<Promise<never> | false>(false);
  const [error, setError] = useState<unknown>(false);
  if (block) throw block;
  if (error) throw error;

  useInsertionEffect(
    () => () => {
      const current = root.current;
      root.current = null;
      current?.unmount();
    },
    [],
  );

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!(containerRect.width > 0 && containerRect.height > 0 && canvas)) return;
    if (!root.current) root.current = createRoot(canvas);
    root.current
      .configure({
        gl,
        scene,
        events,
        shadows,
        linear,
        flat,
        legacy,
        orthographic,
        frameloop,
        dpr,
        performance,
        raycaster,
        camera,
        size: containerRect,
        onPointerMissed: pointerMissed,
        onCreated: (state) => {
          rootState.current = state;
          state.events.connect?.(divRef.current);
          onCreated?.(state);
        },
      })
      .catch(setError);
    root.current.render(
      <Bridge>
        <Boundary set={setError}>
          <Suspense fallback={<Block set={setBlock} />}>{children ?? null}</Suspense>
        </Boundary>
      </Bridge>,
    );
  });

  useEffect(() => {
    const state = rootState.current?.get();
    const target = divRef.current;
    if (state && target && state.events.connected !== target) state.events.connect?.(target);
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      if (!canvas?.isConnected) root.current?.unmount();
    };
  }, []);

  return (
    <div ref={divRef} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", pointerEvents: "auto", ...style }} {...props}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }}>
        <canvas ref={canvasRef} style={{ display: "block" }} />
      </div>
    </div>
  );
}

/** `<Canvas>` with a synchronous WebGL renderer and only the scenes' classes registered (see `extend` above). */
export function SceneCanvas(props: SceneCanvasProps) {
  return (
    <FiberProvider>
      <SceneCanvasImpl {...props} />
    </FiberProvider>
  );
}
