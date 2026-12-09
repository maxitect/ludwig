"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  type RefObject,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { type BookView, type Motion, namedPage, restMotion, stopCount, stopOfPage, turnOf } from "./book-model";

type Quad = [number, number][];
/** Where the verso and the recto lie in the scene's canvas, in its CSS px, corners clockwise from the head at the spine side's left. */
export type BookQuads = { left: Quad; right: Quad };

type Route = "desk" | "casebook";

type BookStage = {
  /** `casebook` on `/casebook`, where the book is open in hand; anywhere else in the stage it is the Desk. */
  route: Route;
  keys: string[];
  setKeys: (keys: string[]) => void;
  pagesRef: RefObject<(HTMLElement | null)[]>;
  /** Which scene holds the book open: null until one draws it (none where the 2D Casebook shows). */
  view: BookView | null;
  setView: (view: BookView | null) => void;
  /** The first page of the rest the book is open at. */
  at: number;
  stop: number;
  turning: boolean;
  /** Whether the turn in progress turns a leaf (not the easel's slide between a verso and its recto). */
  leafTurning: boolean;
  quads: BookQuads | null;
  setQuads: (quads: BookQuads | null) => void;
  canvas: HTMLCanvasElement | null;
  setCanvas: (canvas: HTMLCanvasElement | null) => void;
  /** The current rest, as the scene and the stop: what a turn and a paint belong to. */
  restKey: string;
  /** Whether the pages a turn either way from this rest needs are painted. */
  painted: boolean;
  /** Called by the scene with the rest it painted the pages around. */
  setPaintedFor: (restKey: string) => void;
  motionRef: RefObject<Motion>;
  /** Set by the scene: asks its demand frame loop for a frame. */
  wakeRef: RefObject<() => void>;
  /** Starts a turn to a neighbouring rest, or opens straight at a rest further away. */
  go: (stop: number) => void;
  /** Starts a drag towards a neighbouring rest; false where there is none or a turn is not ready. */
  grab: (to: number) => boolean;
  /** Called by the scene when a turn settles. */
  settle: (stop: number) => void;
};

const BookStageContext = createContext<BookStage | null>(null);
/** The route alone, for the parts that only show or hide by it (the heroes, the frame): a turn does not re-render them. */
const StageRouteContext = createContext<Route>("desk");

/** The stage's route, as `useBookStage().route`, without re-rendering on every turn. */
export function useStageRouteOf() {
  const route = use(StageRouteContext);
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  return hydrated || !served ? route : served;
}

export function useBookStage() {
  const stage = use(BookStageContext);
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  if (!stage) throw new Error("useBookStage needs a BookStageProvider");
  return hydrated || !served ? stage : { ...stage, route: served };
}

const never = () => () => {};

/** The route the server rendered the page for, read back from the frame's `data-stage` when the page first hydrates. */
let served: Route | null = null;

/**
 * The route the stage renders, the server's one while a part of it hydrates: a navigation can start before a streamed
 * part (the Casebook's pages, the Desk's hero) has hydrated, and React does not patch attributes that differ from the
 * server's while it hydrates, so hydrating with the new route left the Desk's `inert` and `aria-hidden` on the open
 * book. Once a part has hydrated it follows the pathname, and React patches the difference.
 */
function useStageRoute(): Route {
  const live = usePathname() === "/casebook" ? "casebook" : "desk";
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  if (hydrated || typeof document === "undefined") return live;
  const rendered = document.querySelector("main[data-stage]")?.getAttribute("data-stage");
  served ??= rendered === "casebook" || rendered === "desk" ? rendered : live;
  return served;
}

/** The page a URL hash names, or 0. */
const pageOfHash = (keys: string[]) => Math.max(0, keys.indexOf(window.location.hash.slice(1)));

/**
 * The state the Desk's scene and the Casebook's printed pages share: one provider in the stage's layout, read by the
 * canvas (through r3f's context bridge) and by the pages laid over it.
 */
export function BookStageProvider({ children }: { children: ReactNode }) {
  const route = useStageRoute();
  const [keys, setKeys] = useState<string[]>([]);
  const pagesRef = useRef<(HTMLElement | null)[]>([]);
  const [view, setView] = useState<BookView | null>(null);
  const [at, setAt] = useState(0);
  /** The rest a turn started from and the stop it heads for: a turn belongs to its scene and rest, so a new rest or scene ends it. */
  const [turn, setTurn] = useState<{ from: string; to: number } | null>(null);
  const [quads, setQuads] = useState<BookQuads | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [paintedFor, setPaintedFor] = useState<string | null>(null);
  const motionRef = useRef<Motion>(restMotion(0));
  const wakeRef = useRef<() => void>(() => {});
  const stop = view ? stopOfPage(view, at) : 0;
  const restKey = `${view}:${stop}`;
  const turning = turn?.from === restKey;
  const leafTurning = turn !== null && turning && view !== null && turnOf(view, stop, turn.to).kind === "leaf";
  const painted = paintedFor === restKey;

  useEffect(() => {
    if (route !== "casebook" || keys.length === 0) return;
    const open = () => {
      setAt(pageOfHash(keys));
      setTurn(null);
    };
    const frame = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", open);
    };
  }, [route, keys]);

  useEffect(() => {
    if (view) motionRef.current = restMotion(stop);
  }, [view, stop]);

  /** Rests the book at a page and names it in the URL, replacing the entry so back still leaves the Casebook. */
  const rest = useCallback(
    (page: number) => {
      setAt(page);
      setTurn(null);
      const key = keys[page];
      if (key) window.history.replaceState(window.history.state, "", `#${key}`);
    },
    [keys],
  );

  const go = useCallback(
    (to: number) => {
      if (!view) return;
      const m = motionRef.current;
      if (m.from !== m.to || to < 0 || to >= stopCount(view, keys.length) || to === m.from) return;
      if (Math.abs(to - m.from) > 1 || !painted) {
        rest(namedPage(view, to, keys.length));
        return;
      }
      Object.assign(m, { to, q: 0, started: performance.now(), dragging: false, bend: to > m.from ? -0.55 : 0.55, corner: 0.25 });
      setTurn({ from: restKey, to });
      wakeRef.current();
    },
    [view, keys.length, painted, restKey, rest],
  );

  const grab = useCallback(
    (to: number) => {
      if (!view || !painted) return false;
      const m = motionRef.current;
      if (m.from !== m.to || to < 0 || to >= stopCount(view, keys.length)) return false;
      Object.assign(m, { to, q: 0, dragging: true, bend: to > m.from ? -0.55 : 0.55 });
      setTurn({ from: restKey, to });
      wakeRef.current();
      return true;
    },
    [view, keys.length, painted, restKey],
  );

  const settle = useCallback(
    (to: number) => {
      if (view) rest(namedPage(view, to, keys.length));
    },
    [view, keys.length, rest],
  );

  const value = useMemo(
    () => ({
      route,
      keys,
      setKeys,
      pagesRef,
      view,
      setView,
      at,
      stop,
      turning,
      leafTurning,
      quads,
      setQuads,
      canvas,
      setCanvas,
      restKey,
      painted,
      setPaintedFor,
      motionRef,
      wakeRef,
      go,
      grab,
      settle,
    }),
    [route, keys, view, at, stop, restKey, turning, leafTurning, quads, canvas, painted, go, grab, settle],
  );
  return (
    <StageRouteContext value={route}>
      <BookStageContext value={value}>{children}</BookStageContext>
    </StageRouteContext>
  );
}
