"use client";

import { Move3dIcon } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SceneBoundary, useLazyScene } from "@/components/desk/desk-scene/lazy-scene";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { loadFound, tapRay } from "@/lib/actions/scene-difference";
import { cn } from "@/utils/cn";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { useTouch } from "../_shared/puzzle-keyboard";
import type { SolverProps } from "../solver-types";
import { CameraButtons, MouseHint, STEPS, TouchHint } from "./camera-controls";
import {
  type CameraStep,
  cameraSteps,
  clampCamera,
  classifyTwoFingers,
  dollyToward,
  easeCamera,
  frameRegion,
  grip,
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
  /** Where two fingers went down, what they turned out to be doing, and where they were when it was last acted on. */
  from: { x: number; y: number }[];
  doing: ReturnType<typeof classifyTwoFingers>;
  last: ReturnType<typeof grip> | null;
  /** The fingers that have moved since then: each reports its own moves, so half a move looks like a pinch. */
  reported: Set<number>;
};
/** What the feedback line says: `lead` is for screen readers only. */
type Said = { text: string; lead?: string };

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
  solved,
  trail,
  notice,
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
  const [status, setStatus] = useState<Said>({ text: "" });
  const [seenNotice, setSeenNotice] = useState(notice);
  const [handled, setHandled] = useState(false);
  const [padsOpen, setPadsOpen] = useState(false);
  const touch = useTouch();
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
  const gestureRef = useRef<Gesture>({ pointers: new Map(), start: null, dragged: false, multi: false, from: [], doing: null, last: null, reported: new Set() });
  const complete = found.size === differenceCount;

  if (notice !== seenNotice) {
    setSeenNotice(notice);
    if (notice) {
      const left = differenceCount - found.size;
      setStatus({
        text:
          notice.kind === "incomplete"
            ? `Not finished: ${left} ${left === 1 ? "difference" : "differences"} still to find.`
            : notice.text,
      });
    }
  }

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
      .catch(() => setStatus({ text: "Your saved finds could not be loaded." }));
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
      if (!result.ok) return say("That tap could not be checked.");
      if (!result.found) return say("Nothing there.");
      const { index, region, note } = result.found;
      if (foundRef.current.has(index)) return say("Already found.");
      const next = new Map(foundRef.current).set(index, { region, note });
      foundRef.current = next;
      setFound(next);
      setSelected(index);
      completedByTap.current = next.size === differenceCount;
      onStateChange({ found: [...next.keys()].sort((a, b) => a - b) });
      setStatus({ lead: `Difference found. ${next.size} of ${differenceCount}. `, text: note });
    } catch {
      say("That tap could not be checked.");
    }
  }

  function investigate(index: number) {
    const difference = foundRef.current.get(index);
    if (!difference) return;
    setSelected(index);
    say(difference.note);
    if (live) fly(frameRegion(scene!, difference.region));
    else setView(bestViewpoint(scene!, difference.region));
  }

  function backToRoom() {
    if (live) fly(OPENING);
    else setView(0);
  }

  /** Says `message` in the feedback line, so that saying the same thing twice is still heard. */
  function say(message: string) {
    said.current = !said.current;
    setStatus({ text: said.current ? message : `${message}\u00a0` });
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

  /** Two fingers on a pane: a pinch zooms towards their middle, a swipe of both turns the view as a right-drag does. */
  function twoFingers(g: Gesture, pane: HTMLElement) {
    g.reported.clear();
    const [a, b] = [...g.pointers.values()];
    const now = grip([a, b]);
    if (!g.doing) {
      g.doing = classifyTwoFingers([g.from[0], g.from[1]], [a, b]);
    } else if (g.last) {
      if (g.doing === "orbit") {
        const h = pane.clientHeight;
        move(orbitBy(cameraRef.current, (now.x - g.last.x) / h, (now.y - g.last.y) / h));
      } else if (g.last.spread > 0 && now.spread > 0) {
        const middle = panePoint(pane, { clientX: now.x, clientY: now.y });
        move(dollyToward(scene!, cameraRef.current, middle, now.spread / g.last.spread));
      }
    }
    g.last = now;
  }

  const gesture = {
    touchAction: live ? (solved || (!touch && atRest(camera)) ? "pan-y" : "none") : "manipulation",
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
        g.from = [...g.pointers.values()];
        g.doing = null;
        g.last = null;
        g.reported.clear();
      }
    },
    onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
      const g = gestureRef.current;
      const last = g.pointers.get(event.pointerId);
      if (!live || !last) return;
      const node = event.currentTarget;
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      // A finger that reports again before the other has: the other is holding still.
      const again = g.reported.has(event.pointerId);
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
        g.reported.add(event.pointerId);
        if (g.reported.size === 2 || again) twoFingers(g, node);
      }
    },
    onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
      const g = gestureRef.current;
      if (!live || !g.pointers.delete(event.pointerId)) return;
      if (g.pointers.size > 0) return;
      setHandled(true);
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
      setStatus({ text: `Column ${next.column + 1} of ${COLUMNS}, row ${next.row + 1} of ${rows}.` });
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

  const pads = !failed;
  const resting = trail
    ? "Room 12 as the night porter last saw it at ten, and as it was found on Christmas morning. Find what changed."
    : "Two rooms, the same but for a few things. Find what changed.";

  return (
    <div
      ref={root}
      className={cn("flex flex-col gap-3 touch:gap-2 touch:pt-2 touch:pb-[max(0.5rem,env(safe-area-inset-bottom))]", !solved && "touch:h-[100cqh]")}
      data-scene-mode={live ? "live" : "static"}
      data-camera={live ? JSON.stringify(pose.position, (_, value) => (typeof value === "number" ? Math.round(value) : value)) : undefined}
    >
      <p className="sr-only">
        {live
          ? "Drag to move the view, right-drag, Alt-drag or swipe with two fingers to turn it about the room, scroll or pinch to zoom, and tap to try a spot. With the keyboard, focus the rooms, move the highlighted square with the arrow keys and press Enter to try it; Shift and an arrow key moves the view, Alt and an arrow key turns it, plus and minus zoom towards the square, and 0 goes back to the whole room. The Camera buttons under the rooms move, turn and zoom the view one step at a time, and go back to the whole room."
          : "Pick a view of the room, then tap a spot to try it. With the keyboard, focus the rooms, move the highlighted square with the arrow keys, Shift and an arrow key moves five squares, and press Enter to try it."}
      </p>
      {!failed && <MouseHint />}
      <div className={solved ? undefined : "touch:grid touch:min-h-0 touch:flex-1 touch:place-items-center touch:[container-type:size]"}>
        <div
          role="group"
          aria-label="The two rooms"
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{ "--aspect": scene.aspect } as CSSProperties}
          className={cn(
            "relative grid gap-4 outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring sm:grid-cols-2 touch:gap-2",
            solved
              ? "touch:grid-cols-2"
              : "touch:w-[min(100cqw,(100cqh-0.5rem)/2*var(--aspect))] touch:grid-cols-1 touch:landscape:w-[min(100cqw,100cqh*2*var(--aspect)+0.5rem)] touch:landscape:grid-cols-2",
          )}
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
              onTap={(point) => {
                setHandled(true);
                void tap(point);
              }}
              onMark={investigate}
              gesture={gesture}
            />
          ))}
        </div>
      </div>
      <div className="grid items-start gap-x-4 gap-y-3 sm:grid-cols-2 touch:gap-y-2 max-md:touch:grid-cols-1">
        <div className={cn("max-md:touch:order-last", solved && "touch:hidden", pads && !padsOpen && "touch-short:hidden")}>
          {pads ? (
            <CameraButtons disabled={!live} onStep={step} onBack={backToRoom} />
          ) : (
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
        </div>
        <section aria-label="What you have found" data-feedback="" className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 touch:flex-nowrap touch:gap-x-2">
            <p className="whitespace-nowrap">
              <span className="touch:sr-only">Found </span>
              <span className="font-mono tabular-nums">{found.size}</span> of <span className="font-mono tabular-nums">{differenceCount}</span>
              <span className="touch:sr-only"> differences.</span>
            </p>
            <ol aria-label="Found differences" className="m-0 flex list-none gap-1 p-0 touch:min-w-0 touch:flex-1 touch:gap-1">
              {[...found].map(([index, { note }], order) => (
                <li key={index} className="touch:max-w-16 touch:min-w-0 touch:flex-1">
                  <Button
                    variant={selected === index ? "default" : "secondary"}
                    size="icon"
                    aria-label={`Difference ${order + 1}: ${note}`}
                    aria-pressed={selected === index}
                    className="size-8 font-mono text-sm tracking-normal touch:h-10 touch:w-full"
                    onClick={() => investigate(index)}
                  >
                    {order + 1}
                  </Button>
                </li>
              ))}
              {Array.from({ length: differenceCount - found.size }, (_, i) => (
                <li key={`left-${i}`} aria-hidden="true" className="size-8 border-2 border-dashed border-muted-foreground touch:h-10 touch:max-w-16 touch:min-w-0 touch:flex-1" />
              ))}
            </ol>
            {pads && !solved && (
              <Button
                variant="secondary"
                size="icon"
                aria-label="Camera buttons"
                aria-expanded={padsOpen}
                className="hidden touch-short:inline-flex"
                onClick={() => setPadsOpen((open) => !open)}
              >
                <Move3dIcon aria-hidden="true" />
              </Button>
            )}
          </div>
          <div className={cn("flex min-h-18 flex-col justify-between gap-1", solved ? "touch:min-h-0" : "touch:h-20")}>
            <p role="status" aria-live="polite" className={cn("touch:text-sm touch:leading-[1.125rem]", !status.text && "sr-only")}>
              {status.lead && <span className="sr-only">{status.lead}</span>}
              {status.text}
            </p>
            {!status.text && <p className="touch:hidden">{resting}</p>}
            {!failed && !solved && <TouchHint folded={handled || status.text.length > 60} />}
          </div>
        </section>
      </div>
    </div>
  );
}
