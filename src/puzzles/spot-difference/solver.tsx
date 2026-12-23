"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { preload } from "react-dom";
import { readPendingTaps, writePendingTaps } from "@/utils/local-progress";
import { loadFoundRegions, tapScene } from "@/lib/actions/spot-difference";
import { isNetworkError, isOffline, OFFLINE_ACTION } from "@/utils/connection";
import { regionCentre } from "../_shared/regions";
import { SceneArt } from "./scene-art";
import { getScene, sceneImage } from "./scenes";
import type { SolverProps } from "../solver-types";
import type * as schema from "./schema";

const OFFLINE_TAP = "Offline. This spot is checked when you reconnect.";
const PENDING_LIMIT = 20;
const COLUMNS = 40;
const GUIDE_EVERY = 5;

type Cursor = { column: number; row: number };
type Point = { x: number; y: number };
type Version = "original" | "altered";
type Sector = { width: number; height: number };

function SceneView({
  label,
  version,
  payload,
  rows,
  sector,
  found,
  pending,
  cursor,
  onTap,
}: {
  label: string;
  version: Version;
  payload: schema.Payload;
  rows: number;
  sector: Sector;
  found: ReadonlyMap<number, schema.Region>;
  pending: readonly Point[];
  cursor: Cursor | null;
  onTap(point: Point): void;
}) {
  const { width, height } = payload;
  const circlePadding = width * 0.008;
  return (
    <div className="paper-sheet">
      <SceneArt
        sceneKey={payload.sceneKey}
        width={width}
        height={height}
        version={version}
        role="img"
        aria-label={label}
        className="cursor-crosshair touch-manipulation select-none"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          onTap({
            x: ((event.clientX - box.left) / box.width) * width,
            y: ((event.clientY - box.top) / box.height) * height,
          });
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden="true"
        >
          {[...found].map(([index, region]) => {
            const { x, y } = regionCentre(region);
            return (
              <ellipse
                key={index}
                data-testid="found-circle"
                cx={x}
                cy={y}
                rx={region.width / 2 + circlePadding}
                ry={region.height / 2 + circlePadding}
                transform={`rotate(-4 ${x} ${y})`}
                fill="none"
                stroke="var(--color-ludwig-red)"
                strokeWidth={3}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
          {pending.map(({ x, y }) => (
            <circle
              key={`${x},${y}`}
              data-testid="pending-mark"
              cx={x}
              cy={y}
              r={width * 0.02}
              fill="none"
              stroke="var(--color-grid-blue)"
              strokeWidth={2}
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {cursor && (
            <g stroke="var(--color-grid-blue)" fill="none">
              {Array.from({ length: COLUMNS / GUIDE_EVERY - 1 }, (_, i) => (
                <line
                  key={`v${i}`}
                  x1={(i + 1) * GUIDE_EVERY * sector.width}
                  y1={0}
                  x2={(i + 1) * GUIDE_EVERY * sector.width}
                  y2={height}
                  strokeWidth={1}
                  strokeDasharray="2 4"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {Array.from(
                { length: Math.floor((rows - 1) / GUIDE_EVERY) },
                (_, i) => (
                  <line
                    key={`h${i}`}
                    x1={0}
                    y1={(i + 1) * GUIDE_EVERY * sector.height}
                    x2={width}
                    y2={(i + 1) * GUIDE_EVERY * sector.height}
                    strokeWidth={1}
                    strokeDasharray="2 4"
                    vectorEffect="non-scaling-stroke"
                  />
                ),
              )}
              <rect
                x={cursor.column * sector.width}
                y={cursor.row * sector.height}
                width={sector.width}
                height={sector.height}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            </g>
          )}
        </svg>
      </SceneArt>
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
  const { puzzleId, sceneKey, width, height, differenceCount } = payload;
  const rows = Math.round((COLUMNS * height) / width);
  const sector: Sector = { width: width / COLUMNS, height: height / rows };
  const scene = getScene(sceneKey);
  // CSS masks fetch in CORS mode, so a preload without crossOrigin downloads the image twice.
  preload(sceneImage(sceneKey, "original"), {
    as: "image",
    crossOrigin: "anonymous",
    fetchPriority: "high",
  });
  const [found, setFound] = useState<ReadonlyMap<number, schema.Region>>(
    new Map(),
  );
  const foundRef = useRef(found);
  const [status, setStatus] = useState("");
  const [cursor, setCursor] = useState<Cursor>({
    column: COLUMNS / 2,
    row: Math.floor(rows / 2),
  });
  const [focused, setFocused] = useState(false);
  const completedByTap = useRef(false);
  const complete = found.size === differenceCount;
  const [pending, setPending] = useState<Point[]>([]);
  const pendingRef = useRef(pending);
  const replaying = useRef(false);
  const [reconnects, setReconnects] = useState(0);

  useEffect(() => {
    const again = () => setReconnects((count) => count + 1);
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, []);

  useEffect(() => {
    const saved = initialState?.found ?? [];
    if (!saved.length) return;
    let cancelled = false;
    loadFoundRegions(puzzleId, saved)
      .then((result) => {
        if (cancelled || !result.ok) return;
        foundRef.current = new Map([
          ...result.regions.map(({ index, region }) => [index, region] as const),
          ...foundRef.current,
        ]);
        setFound(foundRef.current);
      })
      .catch((error) =>
        setStatus(isNetworkError(error) ? OFFLINE_ACTION : "Your saved finds could not be loaded."),
      );
    return () => {
      cancelled = true;
    };
  }, [initialState, puzzleId, reconnects]);

  useEffect(() => {
    registerCheck(() =>
      complete ? { taps: [...found.values()].map(regionCentre) } : null,
    );
  }, [registerCheck, complete, found]);

  useEffect(() => {
    if (complete && completedByTap.current) {
      completedByTap.current = false;
      requestCheck?.();
    }
  }, [complete, requestCheck]);

  function holdPending(taps: Point[]) {
    pendingRef.current = taps;
    setPending(taps);
    writePendingTaps(puzzleId, taps);
  }

  /** The server's verdict on one spot, recorded; throws when it cannot be reached. */
  async function judge(point: Point) {
    const result = await tapScene(puzzleId, point.x, point.y);
    if (!result.ok) return setStatus("That tap could not be checked.");
    if (!result.found) return setStatus("Nothing there.");
    const { index, region } = result.found;
    if (foundRef.current.has(index) || initialState?.found.includes(index)) {
      return setStatus("Already circled.");
    }
    const next = new Map(foundRef.current).set(index, region);
    foundRef.current = next;
    setFound(next);
    // Saved finds may still be on their way, so they are counted from the saved state.
    const all = [...new Set([...(initialState?.found ?? []), ...next.keys()])].sort((a, b) => a - b);
    completedByTap.current = all.length === differenceCount;
    onStateChange({ found: all });
    setStatus(`Difference found. ${all.length} of ${differenceCount}.`);
  }

  async function tap(point: Point) {
    if (complete) return;
    const holdTap = () => {
      const others = pendingRef.current.filter(({ x, y }) => x !== point.x || y !== point.y);
      holdPending([...others, point].slice(-PENDING_LIMIT));
      setStatus(OFFLINE_TAP);
    };
    if (isOffline()) return holdTap();
    try {
      await judge(point);
    } catch (error) {
      if (isNetworkError(error)) return holdTap();
      setStatus("That tap could not be checked.");
    }
  }

  /** Spots tapped offline are judged in turn, on arrival and on reconnecting. */
  const replay = useEffectEvent(async () => {
    if (replaying.current) return;
    replaying.current = true;
    try {
      while (!isOffline() && pendingRef.current.length > 0) {
        const [first] = pendingRef.current;
        await judge(first);
        holdPending(pendingRef.current.slice(1));
      }
    } catch {
      // Still out of reach: they stay for the next reconnection.
    } finally {
      replaying.current = false;
    }
  });

  useEffect(() => {
    pendingRef.current = readPendingTaps(puzzleId);
    setPending(pendingRef.current);
    void replay();
  }, [puzzleId, reconnects]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? GUIDE_EVERY : 1;
    const moves: Record<string, Cursor> = {
      ArrowLeft: { column: -step, row: 0 },
      ArrowRight: { column: step, row: 0 },
      ArrowUp: { column: 0, row: -step },
      ArrowDown: { column: 0, row: step },
    };
    if (event.key === "Enter") {
      event.preventDefault();
      void tap({
        x: (cursor.column + 0.5) * sector.width,
        y: (cursor.row + 0.5) * sector.height,
      });
    } else if (Object.hasOwn(moves, event.key)) {
      event.preventDefault();
      const move = moves[event.key];
      const next = {
        column: Math.min(COLUMNS - 1, Math.max(0, cursor.column + move.column)),
        row: Math.min(rows - 1, Math.max(0, cursor.row + move.row)),
      };
      setCursor(next);
      setStatus(`Column ${next.column + 1} of ${COLUMNS}, row ${next.row + 1} of ${rows}.`);
    }
  }

  const activeCursor = focused && !complete ? cursor : null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-lg">
        Found{" "}
        <span className="font-mono tabular-nums">
          {found.size} of {differenceCount}
        </span>{" "}
        differences.
      </p>
      <p className="sr-only">
        Focus the pictures, move the highlighted sector with the arrow keys,
        Shift and an arrow key moves five sectors, and press Enter to try the
        sector&rsquo;s centre.
      </p>
      <div
        role="group"
        aria-label="The two scenes"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="grid gap-4 outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring sm:grid-cols-2 touch:grid-cols-1"
      >
        <SceneView
          label="Scene one"
          version="original"
          payload={payload}
          rows={rows}
          sector={sector}
          found={found}
          pending={pending}
          cursor={activeCursor}
          onTap={tap}
        />
        <SceneView
          label="Scene two"
          version="altered"
          payload={payload}
          rows={rows}
          sector={sector}
          found={found}
          pending={pending}
          cursor={activeCursor}
          onTap={tap}
        />
      </div>
      <p role="status" aria-live="polite" className="min-h-6">
        {status}
      </p>
      {scene && (
        <p className="text-sm text-muted-foreground">
          {scene.credit.artist}, {scene.credit.work}, {scene.credit.year}.{" "}
          <a href={scene.sourceUrl} className="underline">
            Source
          </a>
        </p>
      )}
    </div>
  );
}
