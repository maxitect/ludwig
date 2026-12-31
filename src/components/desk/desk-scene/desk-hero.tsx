"use client";

import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useReducer, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { DeskSeason } from "@/config/season";
import { cn } from "@/utils/cn";
import { useDeskShape } from "@/utils/use-desk-shape";
import { useFlatDesk } from "@/utils/use-flat-desk";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { CaseFileDialog, caseFileOf, DrawerList, freedScrap, LABEL_HANGS, listLinkClass } from "./drawer-list";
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
  shutMessage,
  sizesOf,
  TRAIL,
  trailLine,
  trailWords,
} from "./model";
import { SceneBoundary, useLazyScene } from "./lazy-scene";
import { hasJamStill, ScenePoster } from "./scene-poster";
import { WALNUT_URL } from "@/config/wood";
import { useStageRouteOf } from "@/components/casebook/book-stage-context";
import { FASTENING_WORDS, type Fastening } from "@/config/desk-fastening";

type CanvasProps = React.ComponentProps<
  typeof import("./desk-canvas").default
>;

const loadScene = () => import("./desk-canvas");
/** The scene's wood, fetched beside its chunk. */
const IMAGES = [WALNUT_URL];

const linkKey = (pile: number, sheet: number) => `${pile}:${sheet}`;


/** The hero's buttons keep a 44 px target under a finger at every size, landscape phones included. */
const controlClass = "pointer-coarse:h-11 pointer-coarse:min-w-11";

/** A sideways drag longer than this sifts the held pile; a left drag is next. */
const SWIPE_PX = 40;
/** Wheel travel per sheet, and the pause before the next sheet can go, so one flick leafs one sheet. */
const WHEEL = { travel: 40, rest: 160 } as const;

/**
 * The Desk's hero: the player's piles on a 3D desk. It renders a labelled list of real links per pile, which the
 * scene presents; the WebGL chunk loads only once the hero is displayed (from `sm`, with scripting and motion,
 * `scene:` in `globals.css`), from hydration. Until its first frame is drawn the hero holds a still of the empty scene
 * (`ScenePoster`) and the scene fades in over it; the lists stay out of sight (shown only while focus is in them), in
 * the accessibility tree. If WebGL fails, or the scene has not drawn within `SCENE_LIMIT_MS`, the hero marks itself
 * failed, with the reason (`webgl2`, `chunk`, `scene`, `context-lost` or `timeout`) in `data-desk-failed`, and the
 * page's shelves come back.
 */
export function DeskHero({ desk, season }: { desk: Desk; season: DeskSeason }) {
  const reduceMotion = useReduceMotion();
  const flat = useFlatDesk();
  const inShape = useDeskShape() === "landscape";
  /** Deferred: the route's commit, in the pick-up's first frames, does not re-render the hero; it follows in a later render (T250). */
  const casebook = useDeferredValue(useStageRouteOf()) === "casebook";
  const hero = useRef<HTMLDivElement>(null);
  const lists = useRef<HTMLDivElement>(null);
  const links = useRef(new Map<string, HTMLElement>());
  const quietFocus = useRef(false);
  const swipe = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const { Scene, failed, sceneFailed, contextLost } = useLazyScene<CanvasProps>(hero, loadScene, reduceMotion || flat || !inShape, { ready, images: IMAGES, plainOnWeak: true });
  const [focused, setFocused] = useState(false);
  const [hover, setHover] = useState(false);
  const [anchors, setAnchors] = useState("");
  const [dealt, dispatch] = useReducer(holdReducer, desk, initialHold);
  /** This hero outlives the desk it was dealt from (a puzzle started, a new day): deal again, and read only the new deal. */
  const deal = { type: "deal", sizes: sizesOf(desk) } as const;
  const hold = holdReducer(dealt, deal);
  if (hold !== dealt) dispatch(deal);
  const [drawers, act] = useReducer(drawersReducer, initialDrawers);
  const showScene = Scene !== null && !reduceMotion && !flat && !failed;
  /** The plain view unmounts the canvas; back in 3D a fresh one mounts, and the lists show until it draws its first frame. */
  const [mounted, setMounted] = useState(showScene);
  if (mounted !== showScene) {
    setMounted(showScene);
    if (!showScene) setReady(false);
  }
  const live = showScene && ready && !casebook;
  const held = hold.pile === null ? null : desk.piles[hold.pile];
  const front = hold.pile === null ? 0 : hold.fronts[hold.pile];

  const markReady = useCallback(() => setReady(true), []);
  const pickUp = useCallback((pile: number) => {
    act({ type: "look", view: "desk" });
    dispatch({ type: "pickUp", pile });
  }, []);
  const look = useCallback((view: "desk" | "drawers") => {
    dispatch({ type: "putDown" });
    act({ type: "look", view });
  }, []);
  const press = useCallback((place: DeskPlace, shut: Fastening | null) => {
    dispatch({ type: "putDown" });
    act({ type: "press", place, shut });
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

  /** Turned to portrait the easel takes over, and on `/casebook` the book is in hand: the pile goes down, and the drawers and any report close. */
  useEffect(() => {
    if (inShape && !casebook) return;
    dispatch({ type: "putDown" });
    act({ type: "look", view: "desk" });
  }, [inShape, casebook]);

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
      ? `${PLACE_NAMES[shown.place]} is ${FASTENING_WORDS[shown.fastening].state}. ${shutMessage(shown, drawers.pulls[shown.place])}${freedScrap(shown, drawers.pulls[shown.place]) ? ` ${LABEL_HANGS}` : ""}`
      : shown.caseFiles.length + shown.sheets.length === 0
        ? `${PLACE_NAMES[shown.place]}: nothing here.`
        : `${PLACE_NAMES[shown.place]}: ${[...shown.caseFiles.map(({ title }) => `case file, ${title}`), ...shown.sheets.map(({ title }) => title)].join("; ")}.${shown.freed ? ` ${shown.freed}` : ""}`;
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
      aria-hidden={casebook || undefined}
      inert={casebook}
      className="hidden scene:block"
      data-desk-failed={failed ?? undefined}
    >
      <h2 id="desk-hero-title" className="sr-only">
        On your desk
      </h2>
      {season === "christmas" && (
        <p className="sr-only">
          It is Christmas on the desk: a sprig of holly lies by the nameplate and two parcels wrapped in a crossword page
          wait underneath.
        </p>
      )}
      {desk.trail && (
        <p className="sr-only">
          The Snowed-In Case&apos;s file lies on the desk&apos;s front right corner,{" "}
          {desk.trail.closed ? "untied and stamped closed" : `tied with red cord: ${trailLine(desk.trail)?.replace(/^First/, "first")}`}.
        </p>
      )}
      <div
        ref={hero}
        data-desk-scene={showScene && ready ? "webgl" : "static"}
        data-held={held?.key}
        data-view={drawers.view}
        data-open={drawers.open ?? undefined}
        data-anchors={live ? anchors : undefined}
        className={cn(
          "relative ml-[calc(50%-50vw)] h-[min(max(22rem,62.5vw),calc(100svh-var(--site-header)))] w-screen touch-pan-y overflow-hidden border-b-2 border-border bg-card text-card-foreground",
          hover && live && "cursor-pointer",
        )}
        onPointerDown={(event) => {
          swipe.current = event.clientX;
        }}
        onPointerUp={(event) => {
          const from = swipe.current;
          swipe.current = null;
          if (from === null || hold.pile === null) return;
          const dx = event.clientX - from;
          if (Math.abs(dx) > SWIPE_PX) sift(dx < 0 ? 1 : -1);
        }}
      >
        <ScenePoster scene="desk" route={casebook ? "casebook" : "desk"} gone={showScene && ready} jammed={hasJamStill(desk.drawers)} />
        <div
          ref={lists}
          className={cn(
            "pointer-events-none mx-auto grid h-full max-w-5xl content-center gap-4 px-4 pt-24 pb-4 opacity-0 sm:grid-cols-2 sm:px-8 lg:grid-cols-4",
            !live && !casebook && "focus-within:pointer-events-auto focus-within:opacity-100",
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
                {pile.more && (
                  <li>
                    <Link href={pile.more.href} prefetch={false} className={listLinkClass} onFocus={putDown}>
                      {pile.more.label}
                    </Link>
                  </li>
                )}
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
              {desk.trail && (
                <li>
                  <Link
                    href="/snowed-in"
                    prefetch={false}
                    className={listLinkClass}
                    ref={(node) => {
                      if (node) links.current.set(TRAIL, node);
                    }}
                    onFocus={putDown}
                  >
                    {trailWords(desk.trail)}
                  </Link>
                </li>
              )}
            </ul>
            <p className="pt-1 text-sm">
              {desk.solved} solved · streak {desk.streak}
            </p>
          </nav>
        </div>
        {showScene && (
          <div
            aria-hidden="true"
            className={cn("absolute inset-0 transition-opacity duration-300", !ready && "pointer-events-none opacity-0")}
          >
            <SceneBoundary onError={sceneFailed}>
              <Scene
                desk={desk}
                season={season}
                hold={hold}
                drawers={drawers}
                onPress={press}
                onRead={read}
                onLook={look}
                onReady={markReady}
                onFailed={contextLost}
                onPickUp={pickUp}
                onNext={next}
                onPrevious={previous}
                onPutDown={putDown}
                onOpen={open}
                onFollow={follow}
                onHover={setHover}
                onAnchors={setAnchors}
                book={inShape}
                ready={ready}
                live={live}
              />
            </SceneBoundary>
          </div>
        )}
        {live && focused && held && (
          <p
            aria-hidden="true"
            className="paper-sheet absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] max-w-[calc(100%-1.5rem)] cursor-text truncate px-3 py-2 text-sm outline-3 outline-offset-2 outline-ring outline-solid sm:max-w-[50%]"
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
            className="paper-sheet absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] max-w-[calc(100%-1.5rem)] cursor-text px-3 py-2 text-sm text-pretty sm:max-w-[min(32rem,55%)]"
          >
            <span className="font-display font-bold tracking-[0.04em] uppercase">
              {shown && PLACE_NAMES[shown.place]}
            </span>{" "}
            {shown?.locked
              ? `${FASTENING_WORDS[shown.fastening].caption}. ${shutMessage(shown, drawers.pulls[shown.place])}${freedScrap(shown, drawers.pulls[shown.place]) ? " Press the label to open it." : ""}`
              : shown && shown.caseFiles.length + shown.sheets.length === 0
                ? "Nothing here."
                : `${shown?.freed ? `${shown.freed} ` : ""}Press what is inside to open it.`}
          </p>
        )}
        {live && !held && (
          <div className="absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2">
            {drawers.view === "desk" ? (
              <Button variant="secondary" size="sm" className={controlClass} onClick={() => look("drawers")}>
                Look at the drawers
              </Button>
            ) : (
              <Button variant="secondary" size="sm" className={controlClass} onClick={() => look("desk")}>
                Back to the desk top
              </Button>
            )}
          </div>
        )}
        {live && held && (
          <div className="absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              className={controlClass}
              disabled={front === 0}
              onClick={previous}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className={controlClass}
              disabled={front === held.sheets.length - 1}
              onClick={next}
            >
              Next
            </Button>
            <Button variant="secondary" size="sm" className={controlClass} onClick={putDown}>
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
