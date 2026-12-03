"use client";

import Link from "next/link";
import {
  Component,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { CaseFileDialog, caseFileOf, DrawerList, listLinkClass } from "./drawer-list";
import {
  BLANK,
  CASEBOOK,
  type DeskPlace,
  type Desk,
  DRAWER_OF,
  drawersReducer,
  holdReducer,
  initialDrawers,
  initialHold,
  PLACE_NAMES,
} from "./model";

type CanvasProps = React.ComponentProps<
  typeof import("./desk-canvas").default
>;

class SceneBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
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

const linkKey = (pile: number, sheet: number) => `${pile}:${sheet}`;

/** Whether this browser can draw WebGL at all, asked before the scene's chunk is fetched. */
function webgl() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}

/** A sideways drag longer than this sifts the held pile; a left drag is next. */
const SWIPE_PX = 40;
/** Wheel travel per sheet, and the pause before the next sheet can go, so one flick leafs one sheet. */
const WHEEL = { travel: 40, rest: 160 } as const;

/**
 * The Desk's hero: the player's piles on a 3D desk. It renders a labelled list of real links per pile, which the
 * scene presents; the WebGL chunk loads only once the hero is displayed (from `sm`, with scripting and motion,
 * `scene:` in `globals.css`), after hydration. Until its first frame is drawn the lists show instead. If WebGL fails
 * the hero marks itself failed and the page's shelves come back.
 */
export function DeskHero({ desk }: { desk: Desk }) {
  const reduceMotion = useReduceMotion();
  const hero = useRef<HTMLDivElement>(null);
  const lists = useRef<HTMLDivElement>(null);
  const links = useRef(new Map<string, HTMLElement>());
  const quietFocus = useRef(false);
  const swipe = useRef<number | null>(null);
  const [Scene, setScene] = useState<ComponentType<CanvasProps> | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hover, setHover] = useState(false);
  const [anchors, setAnchors] = useState("");
  const [hold, dispatch] = useReducer(holdReducer, desk, initialHold);
  const [drawers, act] = useReducer(drawersReducer, initialDrawers);
  const showScene = Scene !== null && !reduceMotion && !failed;
  const live = showScene && ready;
  const held = hold.pile === null ? null : desk.piles[hold.pile];
  const front = hold.pile === null ? 0 : hold.fronts[hold.pile];

  useEffect(() => {
    const node = hero.current;
    if (reduceMotion || Scene || failed || !node) return;
    let current = true;
    let timer = 0;
    const start = () => {
      if (!webgl()) {
        setFailed(true);
        return;
      }
      return import("./desk-canvas").then(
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
  }, [reduceMotion, Scene, failed]);

  const markReady = useCallback(() => setReady(true), []);
  const markFailed = useCallback(() => setFailed(true), []);
  const pickUp = useCallback((pile: number) => {
    act({ type: "look", view: "desk" });
    dispatch({ type: "pickUp", pile });
  }, []);
  const look = useCallback((view: "desk" | "drawers") => {
    dispatch({ type: "putDown" });
    act({ type: "look", view });
  }, []);
  const press = useCallback((place: DeskPlace, locked: boolean) => {
    dispatch({ type: "putDown" });
    act({ type: "press", place, locked });
  }, []);
  const read = useCallback((slug: string) => act({ type: "read", slug }), []);
  const back = useCallback(() => act({ type: "back" }), []);
  const register = useCallback((key: string, node: HTMLElement | null) => {
    if (node) links.current.set(key, node);
    else links.current.delete(key);
  }, []);
  /** Focus on a drawer's button lowers the camera to the drawers, as focus on a sheet picks up its pile. */
  const focusPlace = useCallback(
    (place: DeskPlace) => {
      if (!live) return;
      dispatch({ type: "putDown" });
      const view = DRAWER_OF[place] ? "drawers" : "desk";
      act({ type: "look", view });
    },
    [live],
  );
  const next = useCallback(() => dispatch({ type: "next" }), []);
  const previous = useCallback(() => dispatch({ type: "previous" }), []);
  const putDown = useCallback(() => dispatch({ type: "putDown" }), []);
  const follow = useCallback(
    (key: string) => links.current.get(key)?.click(),
    [],
  );
  const open = useCallback(
    (pile: number, sheet: number) => follow(linkKey(pile, sheet)),
    [follow],
  );

  /** Within the link lists focus is the front sheet, so sifting there moves focus and focus does the sifting. */
  const sift = useCallback(
    (by: 1 | -1) => {
      if (hold.pile === null) return;
      if (lists.current?.contains(document.activeElement)) {
        links.current.get(linkKey(hold.pile, front + by))?.focus();
      } else dispatch({ type: by === 1 ? "next" : "previous" });
    },
    [hold.pile, front],
  );

  useEffect(() => {
    if (hold.pile === null || !live) return;
    const pile = hold.pile;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (lists.current?.contains(document.activeElement)) {
          quietFocus.current = true;
          links.current.get(linkKey(pile, 0))?.focus();
        }
        putDown();
      } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        sift(1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        sift(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hold.pile, live, putDown, sift]);

  useEffect(() => {
    if (hold.pile !== null || !live || drawers.reading) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hold.pile, live, drawers.reading, back]);

  useEffect(() => {
    const node = hero.current;
    if (hold.pile === null || !live || !node) return;
    let travel = 0;
    let resting = 0;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const now = performance.now();
      if (now < resting) return;
      travel += event.deltaY + event.deltaX;
      if (Math.abs(travel) < WHEEL.travel) return;
      sift(travel > 0 ? 1 : -1);
      travel = 0;
      resting = now + WHEEL.rest;
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [hold.pile, live, sift]);

  const place = drawers.tried ?? drawers.open;
  const shown = place ? desk.drawers.find((drawer) => drawer.place === place) : undefined;
  const placeNote = !shown
    ? null
    : shown.locked
      ? `${PLACE_NAMES[shown.place]} is locked. ${shown.message}`
      : shown.caseFiles.length + shown.sheets.length === 0
        ? `${PLACE_NAMES[shown.place]}: nothing here.`
        : `${PLACE_NAMES[shown.place]}: ${[...shown.caseFiles.map(({ title }) => `case file, ${title}`), ...shown.sheets.map(({ title }) => title)].join("; ")}.`;
  const status = held
    ? `Holding ${held.label}: ${held.sheets[front].title}, sheet ${front + 1} of ${held.sheets.length}.`
    : placeNote
      ? placeNote
      : live
        ? drawers.view === "drawers"
          ? "Looking at the drawers."
          : "The piles are on the desk."
        : "";

  return (
    <section
      aria-labelledby="desk-hero-title"
      className="hidden scene:block"
      data-desk-failed={failed ? "" : undefined}
    >
      <h2 id="desk-hero-title" className="sr-only">
        On your desk
      </h2>
      <div
        ref={hero}
        data-desk-scene={live ? "webgl" : "static"}
        data-held={held?.key}
        data-view={drawers.view}
        data-open={drawers.open ?? undefined}
        data-anchors={live ? anchors : undefined}
        className={cn(
          "relative ml-[calc(50%-50vw)] h-[clamp(22rem,62.5vw,calc(100svh-7rem))] w-screen touch-pan-y overflow-hidden border-y-2 border-border bg-card text-card-foreground",
          hover && live && "cursor-pointer",
        )}
        onPointerDown={(event) => {
          swipe.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (swipe.current === null || hold.pile === null) return;
          const dx = event.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(dx) > SWIPE_PX) sift(dx < 0 ? 1 : -1);
        }}
      >
        <div
          ref={lists}
          className={cn(
            "mx-auto grid h-full max-w-5xl content-center gap-4 px-4 sm:grid-cols-2 sm:px-8 lg:grid-cols-4",
            live && "pointer-events-none opacity-0",
          )}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            const to = event.relatedTarget;
            if (lists.current?.contains(to)) return;
            setFocused(false);
            if (to && !hero.current?.contains(to)) putDown();
          }}
        >
          {desk.piles.map((pile, p) => (
            <nav
              key={pile.key}
              aria-labelledby={`desk-pile-${pile.key}`}
              className="paper-sheet min-w-0 p-3"
            >
              <h3
                id={`desk-pile-${pile.key}`}
                className="font-display text-sm font-bold tracking-[0.04em] uppercase"
              >
                {pile.label}
              </h3>
              <ul>
                {pile.sheets.map((sheet, s) => (
                  <li key={sheet.id}>
                    <Link
                      href={sheet.href}
                      prefetch={false}
                      className={listLinkClass}
                      aria-current={
                        hold.pile === p && front === s ? "true" : undefined
                      }
                      ref={(node) => {
                        if (node) links.current.set(linkKey(p, s), node);
                        else links.current.delete(linkKey(p, s));
                      }}
                      onFocus={() => {
                        if (quietFocus.current) {
                          quietFocus.current = false;
                          return;
                        }
                        if (live) dispatch({ type: "pickUp", pile: p, sheet: s });
                      }}
                    >
                      <span className="font-semibold">{sheet.title}</span>
                      <span>
                        , {sheet.typeName}
                        {sheet.solved ? ", solved" : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {desk.drawers.length > 0 && (
            <nav aria-labelledby="desk-drawers" className="paper-sheet min-w-0 p-3">
              <h3
                id="desk-drawers"
                className="font-display text-sm font-bold tracking-[0.04em] uppercase"
              >
                In the drawers
              </h3>
              <DrawerList
                drawers={desk.drawers}
                state={drawers}
                onPress={press}
                onRead={read}
                register={register}
                onFocusPlace={focusPlace}
              />
            </nav>
          )}
          <nav aria-label="Also on the desk" className="paper-sheet min-w-0 p-3">
            <ul>
              {desk.piles.length === 0 && (
                <li>
                  <Link
                    href="/play"
                    prefetch={false}
                    className={listLinkClass}
                    ref={(node) => {
                      if (node) links.current.set(BLANK, node);
                    }}
                    onFocus={putDown}
                  >
                    A blank sheet: start a puzzle
                  </Link>
                </li>
              )}
              <li>
                <Link
                  href="/casebook"
                  prefetch={false}
                  className={listLinkClass}
                  ref={(node) => {
                    if (node) links.current.set(CASEBOOK, node);
                  }}
                  onFocus={putDown}
                >
                  The Casebook
                </Link>
              </li>
            </ul>
            <p className="pt-1 text-sm">
              {desk.solved} solved · streak {desk.streak}
            </p>
          </nav>
        </div>
        {showScene && (
          <div
            aria-hidden="true"
            className={cn("absolute inset-0", !ready && "invisible")}
          >
            <SceneBoundary onError={markFailed}>
              <Scene
                desk={desk}
                hold={hold}
                drawers={drawers}
                onPress={press}
                onRead={read}
                onLook={look}
                onReady={markReady}
                onFailed={markFailed}
                onPickUp={pickUp}
                onNext={next}
                onPrevious={previous}
                onPutDown={putDown}
                onOpen={open}
                onFollow={follow}
                onHover={setHover}
                onAnchors={setAnchors}
              />
            </SceneBoundary>
          </div>
        )}
        {live && focused && held && (
          <p
            aria-hidden="true"
            className="paper-sheet absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate px-3 py-2 text-sm outline-3 outline-offset-2 outline-ring outline-solid sm:max-w-[50%]"
          >
            <span className="font-display font-bold tracking-[0.04em] uppercase">
              {held.label} {front + 1}/{held.sheets.length}
            </span>{" "}
            {held.sheets[front].title}. Enter opens it.
          </p>
        )}
        {live && !held && placeNote && (
          <p
            aria-hidden="true"
            data-desk-note
            className="paper-sheet absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] px-3 py-2 text-sm text-pretty sm:max-w-[min(32rem,55%)]"
          >
            <span className="font-display font-bold tracking-[0.04em] uppercase">
              {shown && PLACE_NAMES[shown.place]}
            </span>{" "}
            {shown?.locked
              ? `Locked. ${shown.message}`
              : shown && shown.caseFiles.length + shown.sheets.length === 0
                ? "Nothing here."
                : "Press what is inside to open it."}
          </p>
        )}
        {live && !held && (
          <div className="absolute right-3 bottom-3 flex gap-2">
            {drawers.view === "desk" ? (
              <Button variant="secondary" size="sm" onClick={() => look("drawers")}>
                Look at the drawers
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => look("desk")}>
                Back to the desk top
              </Button>
            )}
          </div>
        )}
        {live && held && (
          <div className="absolute right-3 bottom-3 flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={front === 0}
              onClick={previous}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={front === held.sheets.length - 1}
              onClick={next}
            >
              Next
            </Button>
            <Button variant="secondary" size="sm" onClick={putDown}>
              Put down
            </Button>
          </div>
        )}
      </div>
      <p role="status" data-desk-status className="sr-only">
        {status}
      </p>
      <CaseFileDialog caseFile={caseFileOf(desk.drawers, drawers.reading)} onClose={back} />
    </section>
  );
}
