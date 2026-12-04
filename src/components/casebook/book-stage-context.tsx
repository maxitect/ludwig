"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, type RefObject, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type BookView, type Motion, namedPage, restMotion, stopCount, stopOfPage } from "./book-model";

type Quad = [number, number][];
/** Where the verso and the recto lie in the scene's canvas, in its CSS px, corners clockwise from the head at the spine side's left. */
export type BookQuads = { left: Quad; right: Quad };

type BookStage = {
  /** `casebook` on `/casebook`, where the book is open in hand; anywhere else in the stage it is the Desk. */
  route: "desk" | "casebook";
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
  quads: BookQuads | null;
  setQuads: (quads: BookQuads | null) => void;
  canvas: HTMLCanvasElement | null;
  setCanvas: (canvas: HTMLCanvasElement | null) => void;
  /** Whether the pages a turn either way needs are painted. */
  painted: boolean;
  setPainted: (painted: boolean) => void;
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

export function useBookStage() {
  const stage = use(BookStageContext);
  if (!stage) throw new Error("useBookStage needs a BookStageProvider");
  return stage;
}

/** The page a URL hash names, or 0. */
const pageOfHash = (keys: string[]) => Math.max(0, keys.indexOf(window.location.hash.slice(1)));

/**
 * The state the Desk's scene and the Casebook's printed pages share: one provider in the stage's layout, read by the
 * canvas (through r3f's context bridge) and by the pages laid over it.
 */
export function BookStageProvider({ children }: { children: ReactNode }) {
  const route: BookStage["route"] = usePathname() === "/casebook" ? "casebook" : "desk";
  const [keys, setKeys] = useState<string[]>([]);
  const pagesRef = useRef<(HTMLElement | null)[]>([]);
  const [view, setView] = useState<BookView | null>(null);
  const [at, setAt] = useState(0);
  const [turning, setTurning] = useState(false);
  const [quads, setQuads] = useState<BookQuads | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [painted, setPainted] = useState(false);
  const motionRef = useRef<Motion>(restMotion(0));
  const wakeRef = useRef<() => void>(() => {});
  const stop = view ? stopOfPage(view, at) : 0;

  useEffect(() => {
    if (route !== "casebook" || keys.length === 0) return;
    const open = () => {
      setAt(pageOfHash(keys));
      setTurning(false);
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

  const go = useCallback(
    (to: number) => {
      if (!view) return;
      const m = motionRef.current;
      if (m.from !== m.to || to < 0 || to >= stopCount(view, keys.length) || to === m.from) return;
      if (Math.abs(to - m.from) > 1) {
        setAt(namedPage(view, to, keys.length));
        return;
      }
      if (!painted) return;
      Object.assign(m, { to, q: 0, started: performance.now(), dragging: false, bend: to > m.from ? -0.55 : 0.55, corner: 0.25 });
      setTurning(true);
      wakeRef.current();
    },
    [view, keys.length, painted],
  );

  const grab = useCallback(
    (to: number) => {
      if (!view || !painted) return false;
      const m = motionRef.current;
      if (m.from !== m.to || to < 0 || to >= stopCount(view, keys.length)) return false;
      Object.assign(m, { to, q: 0, dragging: true, bend: to > m.from ? -0.55 : 0.55 });
      setTurning(true);
      wakeRef.current();
      return true;
    },
    [view, keys.length, painted],
  );

  const settle = useCallback(
    (to: number) => {
      if (!view) return;
      const page = namedPage(view, to, keys.length);
      setAt(page);
      setTurning(false);
      const key = keys[page];
      if (key) window.history.replaceState(window.history.state, "", `#${key}`);
    },
    [view, keys],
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
      quads,
      setQuads,
      canvas,
      setCanvas,
      painted,
      setPainted,
      motionRef,
      wakeRef,
      go,
      grab,
      settle,
    }),
    [route, keys, view, at, stop, turning, quads, canvas, painted, go, grab, settle],
  );
  return <BookStageContext value={value}>{children}</BookStageContext>;
}
