"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SceneBoundary, useLazyScene } from "@/components/desk/desk-scene/lazy-scene";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { loadFound, tapRay } from "@/lib/actions/scene-difference";
import { cn } from "@/utils/cn";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import type { SolverProps } from "../solver-types";
import { CameraButtons, ControlsHint, STEPS } from "./camera-controls";
import {
  type CameraStep,
  cameraSteps,
  clampCamera,
  dollyToward,
  easeCamera,
  frameRegion,
  OPENING,
  orbitBy,
  panBy,
  poseOf,
  poseOfView,
  projectBox,
  rayThrough,
  rayToCentre,
  ZOOM_STEP,
} from "./derive";
import type * as schema from "./schema";
import { getScene, renderPath } from "./scenes";
import { RENDER_WIDTH } from "./scenes/render-size";

type LiveProps = React.ComponentProps<typeof import("./live-canvas").default>;
const loadLive = () => import("./live-canvas");

const COLUMNS = 24;
/** A pointer that goes up within this many pixels of where it went down is a tap. */
const TAP_SLOP = 10;
const FLY_MS = 700;
const STEP_MS = 240;

type Found = ReadonlyMap<number, Omit<schema.Difference, "index">>;
type Cursor = { column: number; row: number };
/** A point of a pane: 0 to 1 across from the left, 0 to 1 down from the top. */
type PanePoint = { x: number; y: number };
type Gesture = {
  pointers: Map<number, { x: number; y: number }>;
  start: { x: number; y: number } | null;
  dragged: boolean;
  multi: boolean;
  spread: number;
};

const panePoint = (pane: HTMLElement, event: { clientX: number; clientY: number }): PanePoint => {
  const box = pane.getBoundingClientRect();
  return {
    x: (event.clientX - box.left - pane.clientLeft) / pane.clientWidth,
    y: (event.clientY - box.top - pane.clientTop) / pane.clientHeight,
  };
};

const atRest = (camera: schema.Camera) =>
  Math.max(Math.abs(camera.panX), Math.abs(camera.panY), Math.abs(camera.dolly), Math.abs(camera.yaw), Math.abs(camera.pitch)) < 1;

/** The viewpoint that shows a region largest while holding it wholly in frame; the opening one if none does. */
function bestViewpoint(scene: schema.Scene, region: schema.Box) {
  let best = 0;
  let area = 0;
  for (const [i, viewpoint] of scene.viewpoints.entries()) {
    const rect = projectBox(scene, poseOfView(viewpoint), region);
    if (!rect || rect.x < 0 || rect.y < 0 || rect.x + rect.width > 1 || rect.y + rect.height > 1) continue;
    if (rect.width * rect.height > area) {
      area = rect.width * rect.height;
      best = i;
    }
  }
  return best;
}

function Pane({
  label,
  version,
  sceneKey,
  scene,
  viewpoint,
  live,
  found,
  cursor,
  rows,
  paneRef,
  onTap,
  onMark,
  gesture,
}: {
  label: string;
  version: "original" | "altered";
  sceneKey: string;
  scene: schema.Scene;
  viewpoint: schema.Viewpoint;
  live: boolean;
  found: Found;
  cursor: Cursor | null;
  rows: number;
  paneRef: (node: HTMLDivElement | null) => void;
  onTap(point: PanePoint): void;
  onMark(index: number): void;
  gesture: {
    onPointerDown(event: React.PointerEvent<HTMLDivElement>): void;
    onPointerMove(event: React.PointerEvent<HTMLDivElement>): void;
    onPointerUp(event: React.PointerEvent<HTMLDivElement>): void;
    onPointerCancel(event: React.PointerEvent<HTMLDivElement>): void;
    touchAction: string;
  };
}) {
  const pose = poseOfView(viewpoint);
  const height = Math.round(RENDER_WIDTH / scene.aspect);
  return (
    <div
      ref={paneRef}
      role="img"
      aria-label={label}
      data-pane={version}
      className={cn(
        "relative w-full cursor-crosshair overflow-hidden border-2 border-border select-none",
        !live && "bg-card",
      )}
      style={{ aspectRatio: `${scene.aspect}`, touchAction: gesture.touchAction }}
      onClick={live ? undefined : (event) => onTap(panePoint(event.currentTarget, event))}
      onPointerDown={gesture.onPointerDown}
      onPointerMove={gesture.onPointerMove}
      onPointerUp={gesture.onPointerUp}
      onPointerCancel={gesture.onPointerCancel}
      onContextMenu={live ? (event) => event.preventDefault() : undefined}
    >
      {!live &&
        (["paper", "ink"] as const).map((theme) => (
          <Image
            key={theme}
            src={renderPath(sceneKey, viewpoint.key, theme, version)}
            width={RENDER_WIDTH}
            height={height}
            alt=""
            unoptimized
            loading="eager"
            draggable={false}
            className={cn("pointer-events-none absolute inset-0 size-full", theme === "paper" ? "ink:hidden" : "hidden ink:block")}
          />
        ))}
      <svg viewBox={`0 0 ${COLUMNS} ${rows}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
        {cursor && (
          <rect
            x={cursor.column}
            y={cursor.row}
            width={1}
            height={1}
            fill="none"
            stroke="var(--color-grid-blue)"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      {!live &&
        [...found].map(([index, { region, note }], order) => {
          const rect = projectBox(scene, pose, region);
          if (!rect) return null;
          return (
            <button
              key={index}
              type="button"
              data-testid="found-mark"
              aria-label={`Difference ${order + 1}: ${note}`}
              className="absolute focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-ring"
              style={{
                left: `${rect.x * 100}%`,
                top: `${rect.y * 100}%`,
                width: `${rect.width * 100}%`,
                height: `${rect.height * 100}%`,
              }}
              onClick={(event) => {
                event.stopPropagation();
                onMark(index);
              }}
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
                <ellipse
                  cx={50}
                  cy={50}
                  rx={54}
                  ry={54}
                  fill="none"
                  stroke="var(--color-ludwig-red)"
                  strokeWidth={3}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </button>
          );
        })}
    </div>
  );
}

export function Solver({
  payload,
  initialState,
  onStateChange,
  registerCheck,
  requestCheck,
}: SolverProps<typeof schema>) {
  const { puzzleId, sceneKey, differenceCount } = payload;
  const scene = getScene(sceneKey);
  if (!scene) throw new Error(`Unknown scene difference scene: ${sceneKey}`);
  const rows = Math.round(COLUMNS / scene.aspect);
  const reduceMotion = useReduceMotion();
  const root = useRef<HTMLDivElement>(null);
  const panes = useRef<(HTMLElement | null)[]>([null, null]);
  const { Scene: Live, failed, sceneFailed, contextLost } = useLazyScene<LiveProps>(root, loadLive, false);
  const [drawn, setDrawn] = useState(false);
  const mounted = Live !== null && !failed;
  const live = mounted && drawn;

  const [found, setFound] = useState<Found>(new Map());
  const foundRef = useRef(found);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [view, setView] = useState(0);
  const [camera, setCamera] = useState<schema.Camera>(OPENING);
  const cameraRef = useRef(camera);
  const flight = useRef(0);
  /** Where a fly in progress will end, so a step pressed during it starts from there. */
  const aim = useRef<schema.Camera | null>(null);
  const said = useRef(false);
  const [cursor, setCursor] = useState<Cursor>({ column: COLUMNS / 2, row: Math.floor(rows / 2) });
  const [focused, setFocused] = useState(false);
  const completedByTap = useRef(false);
  const gestureRef = useRef<Gesture>({ pointers: new Map(), start: null, dragged: false, multi: false, spread: 0 });
  const complete = found.size === differenceCount;

  const move = useCallback(
    (to: schema.Camera) => {
      const next = clampCamera(scene, cameraRef.current, to);
      cameraRef.current = next;
      setCamera(next);
    },
    [scene],
  );

  const halt = useCallback(() => {
    cancelAnimationFrame(flight.current);
    aim.current = null;
  }, []);

  /** Flies the camera to `to` over 700 ms (or `ms`), through the clamp every frame; with reduced motion it cuts. */
  const fly = useCallback(
    (to: schema.Camera, ms = FLY_MS) => {
      halt();
      const target = clampCamera(scene, OPENING, to);
      if (reduceMotion) return move(target);
      aim.current = target;
      const from = cameraRef.current;
      const started = performance.now();
      const step = () => {
        const u = Math.min(1, (performance.now() - started) / ms);
        move(easeCamera(from, target, u));
        if (u < 1) flight.current = requestAnimationFrame(step);
        else aim.current = null;
      };
      flight.current = requestAnimationFrame(step);
    },
    [scene, reduceMotion, move, halt],
  );
  useEffect(() => () => cancelAnimationFrame(flight.current), []);

  useEffect(() => {
    const saved = initialState?.found ?? [];
    if (!saved.length) return;
    let cancelled = false;
    loadFound(puzzleId, saved)
      .then((result) => {
        if (cancelled || !result.ok) return;
        foundRef.current = new Map([
          ...result.differences.map(({ index, region, note }) => [index, { region, note }] as const),
          ...foundRef.current,
        ]);
        setFound(foundRef.current);
      })
      .catch(() => setStatus("Your saved finds could not be loaded."));
    return () => {
      cancelled = true;
    };
  }, [initialState, puzzleId]);

  useEffect(() => {
    registerCheck(() => (complete ? { rays: [...found.values()].map(({ region }) => rayToCentre(scene, region)) } : null));
  }, [registerCheck, complete, found, scene]);

  useEffect(() => {
    if (complete && completedByTap.current) {
      completedByTap.current = false;
      requestCheck?.();
    }
  }, [complete, requestCheck]);

  const pose = live ? poseOf(scene, camera) : poseOfView(scene.viewpoints[view]);

  async function tap(point: PanePoint) {
    if (complete) return;
    try {
      const result = await tapRay(puzzleId, rayThrough(scene!, pose, point));
      if (!result.ok) return setStatus("That tap could not be checked.");
      if (!result.found) return setStatus("Nothing there.");
      const { index, region, note } = result.found;
      if (foundRef.current.has(index)) return setStatus("Already found.");
      const next = new Map(foundRef.current).set(index, { region, note });
      foundRef.current = next;
      setFound(next);
      setSelected(index);
      completedByTap.current = next.size === differenceCount;
      onStateChange({ found: [...next.keys()].sort((a, b) => a - b) });
      setStatus(`Difference found. ${next.size} of ${differenceCount}. ${note}`);
    } catch {
      setStatus("That tap could not be checked.");
    }
  }

  function investigate(index: number) {
    const difference = foundRef.current.get(index);
    if (!difference) return;
    setSelected(index);
    if (live) fly(frameRegion(scene!, difference.region));
    else setView(bestViewpoint(scene!, difference.region));
  }

  function backToRoom() {
    if (live) fly(OPENING);
    else setView(0);
    say("Back to the whole room.");
  }

  /** Says `message` in the status line, so that saying the same thing twice is still heard. */
  function say(message: string) {
    said.current = !said.current;
    setStatus(said.current ? message : `${message}\u00a0`);
  }

  /** One fixed step of the camera, from where any fly in progress will end; a step past the limits says so. */
  function nudge(next: (from: schema.Camera) => schema.Camera, message: string) {
    const from = aim.current ?? cameraRef.current;
    const to = clampCamera(scene!, from, next(from));
    const moved = (Object.keys(to) as (keyof schema.Camera)[]).some((key) => Math.abs(to[key] - from[key]) > 0.5);
    if (!moved) return say("As far as it goes.");
    fly(to, STEP_MS);
    say(message);
  }

  const step = (key: CameraStep) => nudge((from) => cameraSteps[key](scene!, from), STEPS[key].said);

  const gesture = {
    touchAction: live ? (atRest(camera) ? "pan-y" : "none") : "manipulation",
    onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
      if (!live) return;
      const g = gestureRef.current;
      event.currentTarget.setPointerCapture(event.pointerId);
      g.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (g.pointers.size === 1) {
        g.start = { x: event.clientX, y: event.clientY };
        g.dragged = false;
        g.multi = false;
      } else {
        g.multi = true;
        const [a, b] = [...g.pointers.values()];
        g.spread = Math.hypot(a.x - b.x, a.y - b.y);
      }
    },
    onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
      const g = gestureRef.current;
      const last = g.pointers.get(event.pointerId);
      if (!live || !last) return;
      const node = event.currentTarget;
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      g.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      halt();
      if (g.pointers.size === 1) {
        if (!g.dragged && g.start && Math.hypot(event.clientX - g.start.x, event.clientY - g.start.y) > TAP_SLOP) {
          g.dragged = true;
        }
        if (!g.dragged) return;
        const h = node.clientHeight;
        move(
          event.buttons & 2 || event.altKey
            ? orbitBy(cameraRef.current, dx / h, dy / h)
            : panBy(scene!, cameraRef.current, dx / h, dy / h),
        );
      } else if (g.pointers.size === 2) {
        const [a, b] = [...g.pointers.values()];
        const spread = Math.hypot(a.x - b.x, a.y - b.y);
        if (g.spread > 0 && spread > 0) {
          const middle = panePoint(node, { clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
          move(dollyToward(scene!, cameraRef.current, middle, spread / g.spread));
        }
        g.spread = spread;
      }
    },
    onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
      const g = gestureRef.current;
      if (!live || !g.pointers.delete(event.pointerId)) return;
      if (g.pointers.size > 0) return;
      if (!g.multi && !g.dragged && event.button === 0) void tap(panePoint(event.currentTarget, event));
      g.start = null;
    },
    onPointerCancel(event: React.PointerEvent<HTMLDivElement>) {
      const g = gestureRef.current;
      g.pointers.delete(event.pointerId);
      g.dragged = true;
    },
  };

  useEffect(() => {
    if (!live) return;
    const nodes = panes.current.filter((node): node is HTMLElement => node !== null);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      halt();
      const node = event.currentTarget as HTMLElement;
      move(dollyToward(scene, cameraRef.current, panePoint(node, event), Math.exp(-event.deltaY * 0.0015)));
    };
    for (const node of nodes) node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      for (const node of nodes) node.removeEventListener("wheel", onWheel);
    };
  }, [live, move, scene, halt]);

  const cursorPoint = { x: (cursor.column + 0.5) / COLUMNS, y: (cursor.row + 0.5) / rows };

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey) return;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const way = event.key.replace("Arrow", "").toLowerCase() as "left" | "right" | "up" | "down";
    if (event.altKey) {
      if (!live || !Object.hasOwn(moves, event.key)) return;
      event.preventDefault();
      step(`turn-${way}`);
    } else if (event.key === "Enter") {
      event.preventDefault();
      void tap(cursorPoint);
    } else if (Object.hasOwn(moves, event.key)) {
      event.preventDefault();
      const [dc, dr] = moves[event.key];
      if (event.shiftKey && live) return step(`move-${way}`);
      const by = event.shiftKey ? 5 : 1;
      const next = {
        column: Math.min(COLUMNS - 1, Math.max(0, cursor.column + dc * by)),
        row: Math.min(rows - 1, Math.max(0, cursor.row + dr * by)),
      };
      setCursor(next);
      setStatus(`Column ${next.column + 1} of ${COLUMNS}, row ${next.row + 1} of ${rows}.`);
    } else if (live && (event.key === "+" || event.key === "=" || event.key === "-")) {
      event.preventDefault();
      const out = event.key === "-";
      nudge((from) => dollyToward(scene!, from, cursorPoint, out ? 1 / ZOOM_STEP : ZOOM_STEP), STEPS[out ? "zoom-out" : "zoom-in"].said);
    } else if (event.key === "0") {
      event.preventDefault();
      backToRoom();
    }
  }

  const foundBoxes = useMemo(() => [...found.values()].map(({ region }) => region), [found]);
  const activeCursor = focused && !complete ? cursor : null;
  const viewpoint = scene.viewpoints[view];

  return (
    <div
      ref={root}
      className="flex flex-col gap-4"
      data-scene-mode={live ? "live" : "static"}
      data-camera={live ? JSON.stringify(pose.position, (_, value) => (typeof value === "number" ? Math.round(value) : value)) : undefined}
    >
      <div className="flex flex-col gap-x-8 gap-y-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-lg">
          Found{" "}
          <span className="font-mono tabular-nums">
            {found.size} of {differenceCount}
          </span>{" "}
          differences.
        </p>
        {!failed && <ControlsHint />}
      </div>
      <p className="sr-only">
        {live
          ? "Drag to move the view, right-drag or Alt-drag to turn it about the room, scroll or pinch to zoom, and tap to try a spot. With the keyboard, focus the rooms, move the highlighted square with the arrow keys and press Enter to try it; Shift and an arrow key moves the view, Alt and an arrow key turns it, plus and minus zoom towards the square, and 0 goes back to the whole room. The Camera buttons under the rooms move, turn and zoom the view one step at a time, and go back to the whole room."
          : "Pick a view of the room, then tap a spot to try it. With the keyboard, focus the rooms, move the highlighted square with the arrow keys, Shift and an arrow key moves five squares, and press Enter to try it."}
      </p>
      {!live && (
        <ToggleGroup
          type="single"
          size="sm"
          aria-label="View"
          value={viewpoint.key}
          onValueChange={(key) => {
            const index = scene.viewpoints.findIndex((candidate) => candidate.key === key);
            if (index >= 0) setView(index);
          }}
          className="flex-wrap"
        >
          {scene.viewpoints.map(({ key, label }) => (
            <ToggleGroupItem key={key} value={key}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      <div
        role="group"
        aria-label="The two rooms"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="relative grid gap-4 outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring sm:grid-cols-2 touch:grid-cols-1"
      >
        {mounted && Live && (
          <SceneBoundary onError={sceneFailed}>
            <Live
              sceneKey={sceneKey}
              camera={camera}
              panes={panes}
              found={foundBoxes}
              onLost={contextLost}
              onFrame={() => setDrawn(true)}
            />
          </SceneBoundary>
        )}
        {(["original", "altered"] as const).map((version, i) => (
          <Pane
            key={version}
            label={i === 0 ? "Room one" : "Room two"}
            version={version}
            sceneKey={sceneKey}
            scene={scene}
            viewpoint={viewpoint}
            live={live}
            found={found}
            cursor={activeCursor}
            rows={rows}
            paneRef={(node) => {
              panes.current[i] = node;
            }}
            onTap={tap}
            onMark={investigate}
            gesture={gesture}
          />
        ))}
      </div>
      <div className="flex flex-col items-start gap-4 lg:flex-row lg:justify-between">
        <p role="status" aria-live="polite" className="min-h-6">
          {status}
        </p>
        {live && <CameraButtons onStep={step} onBack={backToRoom} />}
      </div>
      {found.size > 0 && (
        <ol aria-label="Found differences" className="flex flex-col gap-3">
          {[...found].map(([index, { note }], order) => (
            <li key={index} className="flex flex-col items-start gap-1">
              <Button
                variant={selected === index ? "default" : "secondary"}
                size="sm"
                onClick={() => investigate(index)}
              >
                Difference {order + 1}
              </Button>
              <p>{note}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
