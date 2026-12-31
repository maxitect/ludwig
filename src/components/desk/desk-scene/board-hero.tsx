"use client";

import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useReducer, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DeskSeason } from "@/config/season";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/utils/cn";
import { useDeskShape } from "@/utils/use-desk-shape";
import { useFlatDesk } from "@/utils/use-flat-desk";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { atChest, boardReducer, initialBoard, pagesOf } from "./board-model";
import { CaseFileDialog, caseFileOf, DrawerList, findOf, freedScrap, LABEL_HANGS } from "./drawer-list";
import { SceneBoundary, useLazyScene } from "./lazy-scene";
import { hasJamStill, ScenePoster } from "./scene-poster";
import { WALNUT_URL } from "@/config/wood";
import { BLANK, CASEBOOK, type DeskPlace, type Desk, DRAWER_OF, drawersReducer, initialDrawers, PLACE_NAMES, shutMessage, sizesOf, TRAIL, trailLine, trailWords } from "./model";
import { useStageRouteOf } from "@/components/casebook/book-stage-context";
import { FASTENING_WORDS, type Fastening } from "@/config/desk-fastening";

type CanvasProps = React.ComponentProps<typeof import("./board-canvas").default>;

const loadScene = () => import("./board-canvas");
/** The scene's wood, fetched beside its chunk. */
const IMAGES = [WALNUT_URL];

const linkKey = (group: number, card: number) => `${group}:${card}`;

const listLinkClass =
  "block truncate py-3 text-sm leading-5 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

/** The board's edges out of the scene's anchors, or "" while they are cleared. */
const boardEdges = (anchors: string) => anchors.match(/(?:^| )board-(?:left|right):[\d.]+,[\d.]+/g)?.join("") ?? "";

/** Where the scene puts the middles of the board's edges, in percent of the hero; the middles of its sides until it says. */
function boardSides(anchors: string) {
  const at = (key: string, fallback: [number, number]) => {
    const match = new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`).exec(anchors);
    return match ? ([Number(match[1]) * 100, Number(match[2]) * 100] as const) : fallback;
  };
  return { left: at("board-left", [0, 50]), right: at("board-right", [100, 50]) };
}

/** A sideways drag longer than this browses the held card's group; a left drag is the next card. */
const SWIPE_PX = 40;

/** What an open place holds, or why a shut one is shut, for the caption over the band and the status line. */
function placeWords(drawer: Desk["drawers"][number], pulls?: number) {
  if (drawer.locked) return `${FASTENING_WORDS[drawer.fastening].caption}. ${shutMessage(drawer, pulls)}`;
  const things = [...drawer.caseFiles.map(({ title }) => `case file, ${title}`), ...drawer.sheets.map(({ title }) => title)];
  return things.length === 0 ? "Nothing here." : `${drawer.freed ? `${drawer.freed} Inside: ` : ""}${things.join("; ")}. Press one to take it out.`;
}

/**
 * The Desk's hero on portrait screens: the player's groups as cards pinned to a drawing board on an easel, and the
 * desk's drawers in the plan chest between its legs. It renders a labelled list of real links per group and the
 * drawer list, which the scene presents; the WebGL chunk loads only once the hero is displayed (`board:` in
 * `globals.css`, with scripting and motion), from hydration. Until its first frame the hero holds a still of the empty
 * easel (`ScenePoster`) and the scene fades in over it; the lists stay out of sight (shown only while focus is in them).
 * Taking a card or a find adds a history entry, so the system back gesture puts it back. If WebGL fails, or the scene
 * has not drawn within `SCENE_LIMIT_MS`, the hero marks itself failed, with the reason in `data-desk-failed`, and the
 * page's shelves come back.
 */
export function BoardHero({ desk, season }: { desk: Desk; season: DeskSeason }) {
  const reduceMotion = useReduceMotion();
  const flat = useFlatDesk();
  const inShape = useDeskShape() === "portrait";
  /** Deferred: the route's commit, in the pick-up's first frames, does not re-render the hero; it follows in a later render (T250). */
  const casebook = useDeferredValue(useStageRouteOf()) === "casebook";
  const hero = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const lists = useRef<HTMLDivElement>(null);
  const links = useRef(new Map<string, HTMLElement>());
  const pushed = useRef(false);
  const swipe = useRef<number | null>(null);
  const [clear, setClear] = useState(0);
  const [ready, setReady] = useState(false);
  const { Scene, failed, sceneFailed, contextLost } = useLazyScene<CanvasProps>(hero, loadScene, reduceMotion || flat || !inShape, { ready, images: IMAGES, plainOnWeak: true });
  const [focused, setFocused] = useState(false);
  const [anchors, setAnchors] = useState("");
  const [dealt, dispatch] = useReducer(boardReducer, desk, initialBoard);
  /** This hero outlives the desk it was dealt from (a puzzle started, a new day): deal again, and read only the new deal. */
  const deal = { type: "deal", sizes: sizesOf(desk) } as const;
  const board = boardReducer(dealt, deal);
  if (board !== dealt) dispatch(deal);
  const [drawers, act] = useReducer(drawersReducer, initialDrawers);
  /** The find in the hand: a reducer, so putting it back can run in the effects that put the board card back. */
  const [found, setFound] = useReducer((_: string | null, key: string | null) => key, null);
  const showScene = Scene !== null && !reduceMotion && !flat && !failed;
  /** The plain view unmounts the canvas; back in 3D a fresh one mounts, and the lists show until it draws its first frame. */
  const [mounted, setMounted] = useState(showScene);
  if (mounted !== showScene) {
    setMounted(showScene);
    if (!showScene) setReady(false);
  }
  const live = showScene && ready && !casebook;
  const group = desk.piles[board.group];
  const pages = group ? pagesOf(group.sheets.length) : 1;
  const held = group && board.held !== null ? group.sheets[board.held] : null;
  const taken = findOf(desk.drawers, found);
  const chest = live && atChest(drawers);

  /** Drops the history entry a take added; true if there was one. */
  const dropEntry = useCallback(() => {
    if (!pushed.current) return false;
    pushed.current = false;
    window.history.back();
    return true;
  }, []);

  useEffect(() => {
    const node = band.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setClear(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (!pushed.current) return;
      pushed.current = false;
      dispatch({ type: "putBack" });
      setFound(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /** Taking into the hand from rest adds the one history entry the back gesture drops. */
  const pushEntry = useCallback(() => {
    if (pushed.current) return;
    window.history.pushState(null, "", window.location.href);
    pushed.current = true;
  }, []);
  const take = useCallback(
    (card: number, to?: number) => {
      pushEntry();
      setFound(null);
      act({ type: "look", view: "desk" });
      dispatch({ type: "take", card, group: to });
    },
    [pushEntry],
  );
  /** A hidden puzzle or the note, taken from its drawer or from under the pad into the hand. */
  const takeFind = useCallback(
    (key: string) => {
      pushEntry();
      dispatch({ type: "putBack" });
      setFound(key);
    },
    [pushEntry],
  );
  const putBack = useCallback(() => {
    dropEntry();
    dispatch({ type: "putBack" });
    setFound(null);
  }, [dropEntry]);
  const lookAtChest = useCallback(() => {
    putBack();
    act({ type: "look", view: "drawers" });
  }, [putBack]);
  const toBoard = useCallback(() => {
    putBack();
    act({ type: "look", view: "desk" });
  }, [putBack]);
  const press = useCallback(
    (place: DeskPlace, shut: Fastening | null) => {
      putBack();
      act({ type: "press", place, shut });
    },
    [putBack],
  );
  const read = useCallback((slug: string) => act({ type: "read", slug }), []);
  const register = useCallback((key: string, node: HTMLElement | null) => {
    if (node) links.current.set(key, node);
    else links.current.delete(key);
  }, []);
  /** Focus on a drawer's button lowers the camera to the chest, as focus on a card's link takes the card. */
  const focusPlace = useCallback(
    (place: DeskPlace) => {
      if (!live) return;
      putBack();
      if (DRAWER_OF[place] && drawers.view !== "drawers") act({ type: "look", view: "drawers" });
    },
    [live, putBack, drawers.view],
  );

  /** Turned to landscape the desk takes over, and on `/casebook` the book is in hand: the held card goes back and the camera returns to the board. */
  useEffect(() => {
    if (!inShape || casebook) toBoard();
  }, [inShape, casebook, toBoard]);
  const show = useCallback(
    (to: number) => {
      dropEntry();
      dispatch({ type: "show", group: to });
    },
    [dropEntry],
  );
  const next = useCallback(() => dispatch({ type: "next" }), []);
  const previous = useCallback(() => dispatch({ type: "previous" }), []);
  const markReady = useCallback(() => setReady(true), []);

  /** Follows a card's link, after dropping the take's history entry so back from the puzzle lands on the Desk once. */
  const follow = useCallback(
    (key: string) => {
      const link = links.current.get(key);
      if (!link) return;
      if (dropEntry()) window.addEventListener("popstate", () => link.click(), { once: true });
      else link.click();
    },
    [dropEntry],
  );
  const open = useCallback(
    (card: number) => follow(group ? linkKey(board.group, card) : BLANK),
    [follow, group, board.group],
  );
  const trail = useCallback(() => follow(TRAIL), [follow]);

  /** Within the link lists focus is the held card, so browsing there moves focus and focus does the taking. */
  const browse = useCallback(
    (by: 1 | -1) => {
      if (board.held === null) return;
      if (lists.current?.contains(document.activeElement)) {
        links.current.get(linkKey(board.group, board.held + by))?.focus();
      } else dispatch({ type: by === 1 ? "next" : "previous" });
    },
    [board.group, board.held],
  );

  useEffect(() => {
    const node = hero.current;
    if (board.held === null || !live || !node) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-board-groups]")) return;
      if (event.key === "Escape") putBack();
      else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        browse(1);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        browse(-1);
      }
    };
    node.addEventListener("keydown", onKey);
    return () => node.removeEventListener("keydown", onKey);
  }, [board.held, live, putBack, browse]);

  /** Escape at the chest puts a find back, then shuts what is open, then returns to the board, as on the desk. */
  useEffect(() => {
    if (!chest || drawers.reading) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (found) putBack();
      else act({ type: "back" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chest, drawers.reading, found, putBack]);

  const arrows = live && !held && !chest && pages > 1;
  /**
   * The board's edges as last published: a turn clears the anchors while the cards move, but the board stays put (T288).
   * The arrows show only once the scene has published them, so they never stand at a guess first (T291).
   */
  const [edges, setEdges] = useState("");
  const published = boardEdges(anchors);
  if (arrows && published && published !== edges) setEdges(published);
  const sides = boardSides(edges);

  const place = drawers.tried ?? drawers.open;
  const shown = live && place ? desk.drawers.find((drawer) => drawer.place === place) : undefined;
  const caption = taken ? `${taken.sheet.title}, ${taken.sheet.typeName}. Press it to open it.` : shown ? `${placeWords(shown, drawers.pulls[shown.place])}${freedScrap(shown, drawers.pulls[shown.place]) ? " Press the label to take it." : ""}` : null;
  const status = taken
    ? `Holding ${taken.sheet.title}.`
    : shown
      ? `${PLACE_NAMES[shown.place]}: ${placeWords(shown, drawers.pulls[shown.place])}${freedScrap(shown, drawers.pulls[shown.place]) ? ` ${LABEL_HANGS}` : ""}`
      : held && board.held !== null
        ? `Holding ${held.title}, card ${board.held + 1} of ${group.sheets.length} in ${group.label}.`
        : chest
          ? "Looking at the plan chest's drawers."
          : live && group
            ? `${group.label} on the board${pages > 1 ? `, board ${board.page + 1} of ${pages}` : ""}.`
            : "";

  return (
    <section
      aria-labelledby="board-hero-title"
      aria-hidden={casebook || undefined}
      inert={casebook}
      className="hidden board:block"
      data-desk-failed={failed ?? undefined}
    >
      <h2 id="board-hero-title" className="sr-only">
        On your drawing board
      </h2>
      {season === "christmas" && (
        <p className="sr-only">
          It is Christmas at the easel: a sprig of holly is pinned to the board&apos;s corner and two parcels wrapped in a
          crossword page stand on the floor beside the plan chest, to its left.
        </p>
      )}
      {desk.trail && (
        <p className="sr-only">
          The Snowed-In Case&apos;s file stands on the plan chest under the board,{" "}
          {desk.trail.closed ? "untied and stamped closed" : `tied with red cord: ${trailLine(desk.trail)?.replace(/^First/, "first")}`}.
        </p>
      )}
      <div
        ref={hero}
        data-board-scene={showScene && ready ? "webgl" : "static"}
        data-group={group?.key}
        data-held={found ?? board.held ?? undefined}
        data-view={drawers.view}
        data-open={drawers.open ?? undefined}
        data-tried={drawers.tried ?? undefined}
        data-chest={chest ? "" : undefined}
        data-anchors={live ? anchors : undefined}
        className={cn(
          "relative ml-[calc(50%-50vw)] h-[calc(100svh-var(--site-header))] w-screen touch-pan-y overflow-hidden border-b-2 border-border bg-card text-card-foreground",
          live && focused && "outline-3 -outline-offset-3 outline-ring outline-solid",
        )}
        onPointerDown={(event) => {
          swipe.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (swipe.current === null || board.held === null) return;
          const dx = event.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(dx) > SWIPE_PX) browse(dx < 0 ? 1 : -1);
        }}
      >
        <ScenePoster scene="easel" route={casebook ? "casebook" : "desk"} gone={showScene && ready} clear={clear} jammed={hasJamStill(desk.drawers)} />
        <div
          ref={lists}
          className={cn(
            "pointer-events-none flex h-full flex-col gap-4 overflow-y-auto p-4 pt-14 opacity-0",
            !live && !casebook && "focus-within:pointer-events-auto focus-within:opacity-100",
          )}
          onFocus={(event) => {
            setFocused(true);
            const key = [...links.current].find(([, node]) => node === event.target)?.[0];
            if (live && key?.startsWith("find:")) takeFind(key);
          }}
          onClick={(event) => {
            const key = [...links.current].find(([, node]) => node === event.target)?.[0];
            if (!key?.startsWith("find:") || !pushed.current) return;
            event.preventDefault();
            follow(key);
          }}
          onBlur={(event) => {
            const to = event.relatedTarget;
            if (lists.current?.contains(to)) return;
            setFocused(false);
            if (to && !hero.current?.contains(to)) putBack();
          }}
        >
          {desk.piles.map((pile, g) => (
            <nav key={pile.key} aria-labelledby={`board-group-${pile.key}`} className="paper-sheet p-3">
              <h3
                id={`board-group-${pile.key}`}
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
                      aria-current={board.group === g && board.held === s ? "true" : undefined}
                      ref={(node) => {
                        if (node) links.current.set(linkKey(g, s), node);
                        else links.current.delete(linkKey(g, s));
                      }}
                      onFocus={() => {
                        if (live) take(s, g);
                      }}
                      onClick={(event) => {
                        if (!pushed.current) return;
                        event.preventDefault();
                        follow(linkKey(g, s));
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
                    <Link
                      href={pile.more.href}
                      prefetch={false}
                      className={listLinkClass}
                      onFocus={() => {
                        if (live) toBoard();
                      }}
                    >
                      {pile.more.label}
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          ))}
          {desk.piles.length === 0 && (
            <nav aria-label="On the board" className="paper-sheet p-3">
              <Link
                href="/play"
                prefetch={false}
                className={listLinkClass}
                ref={(node) => {
                  if (node) links.current.set(BLANK, node);
                }}
              >
                A blank sheet: start a puzzle
              </Link>
            </nav>
          )}
          {desk.drawers.length > 0 && (
            <nav aria-labelledby="board-drawers" className="paper-sheet p-3">
              <h3 id="board-drawers" className="font-display text-sm font-bold tracking-[0.04em] uppercase">
                In the drawers
              </h3>
              <DrawerList drawers={desk.drawers} state={drawers} onPress={press} onRead={read} register={register} onFocusPlace={focusPlace} />
            </nav>
          )}
          <nav aria-label="Beside the plan chest" className="paper-sheet p-3">
            <Link
              href="/casebook"
              prefetch={false}
              className={listLinkClass}
              ref={(node) => {
                if (node) links.current.set(CASEBOOK, node);
                else links.current.delete(CASEBOOK);
              }}
              onFocus={() => {
                if (live) toBoard();
              }}
            >
              The Casebook
            </Link>
          </nav>
          {desk.trail && (
            <nav aria-label="At the easel's foot" className="paper-sheet p-3">
              <Link
                href="/snowed-in"
                prefetch={false}
                className={listLinkClass}
                ref={(node) => {
                  if (node) links.current.set(TRAIL, node);
                  else links.current.delete(TRAIL);
                }}
                onFocus={() => {
                  if (live) toBoard();
                }}
              >
                {trailWords(desk.trail)}
              </Link>
            </nav>
          )}
        </div>
        {showScene && (
          <div aria-hidden="true" className={cn("absolute inset-0 transition-opacity duration-300", !ready && "pointer-events-none opacity-0")}>
            <SceneBoundary onError={sceneFailed}>
              <Scene
                desk={desk}
                season={season}
                board={board}
                drawers={drawers}
                found={found}
                onReady={markReady}
                onFailed={contextLost}
                onTake={take}
                onNext={next}
                onPrevious={previous}
                onPutBack={putBack}
                onOpen={open}
                onTrail={trail}
                onAnchors={setAnchors}
                onLook={lookAtChest}
                onPress={press}
                onRead={read}
                onTakeFind={takeFind}
                onOpenFind={follow}
                clear={clear}
                book={inShape}
                ready={ready}
              />
            </SceneBoundary>
          </div>
        )}
        {live && caption && (
          <p
            aria-hidden="true"
            data-easel-caption
            className="paper-sheet absolute inset-x-[max(0.75rem,env(safe-area-inset-left))] bottom-[calc(4.5rem+env(safe-area-inset-bottom))] cursor-text px-3 py-2 text-sm text-pretty"
          >
            <span className="font-display font-bold tracking-[0.04em] uppercase">{taken ? "In your hand" : shown && PLACE_NAMES[shown.place]}</span>{" "}
            {caption}
          </p>
        )}
        {live && !chest && !found && !held && pages > 1 && (
          <p
            aria-hidden="true"
            data-board-count
            className="absolute top-[3.625rem] left-4 cursor-text font-display text-xs leading-4 font-bold tracking-[0.04em] uppercase sm:left-8"
          >
            Board {board.page + 1} of {pages}
          </p>
        )}
        {arrows && edges && (
          <>
            <div className="absolute flex -translate-y-1/2" style={{ left: `max(0.25rem, calc(${sides.left[0]}% - 3.25rem))`, top: `${sides.left[1]}%` }}>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Previous board"
                disabled={board.page === 0}
                onClick={() => dispatch({ type: "turn", by: -1 })}
              >
                <ChevronLeft />
              </Button>
            </div>
            <div className="absolute flex -translate-y-1/2" style={{ right: `max(0.25rem, calc(${100 - sides.right[0]}% - 3.25rem))`, top: `${sides.right[1]}%` }}>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Next board"
                disabled={board.page === pages - 1}
                onClick={() => dispatch({ type: "turn", by: 1 })}
              >
                <ChevronRight />
              </Button>
            </div>
          </>
        )}
        <div
          ref={band}
          data-board-band
          className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-center justify-center gap-2 px-2 pb-[env(safe-area-inset-bottom)] *:pointer-events-auto"
        >
          {live && found && (
            <>
              <Button variant="secondary" size="sm" onClick={() => follow(found)}>
                Open
              </Button>
              <Button variant="secondary" size="sm" onClick={putBack}>
                Put back
              </Button>
            </>
          )}
          {live && !found && chest && drawers.open && drawers.open !== "under-pad" && (
            <Button variant="secondary" size="sm" onClick={() => act({ type: "back" })}>
              Back to the drawers
            </Button>
          )}
          {live && !found && chest && (
            <Button variant="secondary" size="sm" onClick={toBoard}>
              Back to the board
            </Button>
          )}
          {live && held && (
            <>
              <Button variant="secondary" size="sm" disabled={board.held === 0} onClick={previous}>
                Previous
              </Button>
              <Button variant="secondary" size="sm" onClick={putBack}>
                Put back
              </Button>
              <Button variant="secondary" size="sm" disabled={board.held === group.sheets.length - 1} onClick={next}>
                Next
              </Button>
            </>
          )}
          {live && !held && !chest && desk.piles.length > 1 && (
            <ToggleGroup
              type="single"
              size="sm"
              aria-label="Groups on the board"
              data-board-groups
              value={String(board.group)}
              onValueChange={(value) => {
                if (value) show(Number(value));
              }}
              className="max-w-full overflow-x-auto"
            >
              {desk.piles.map((pile, g) => (
                <ToggleGroupItem key={pile.key} value={String(g)} className="shrink px-2 text-center leading-tight whitespace-normal">
                  {pile.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
        </div>
      </div>
      <p role="status" data-board-status className="sr-only">
        {status}
      </p>
      <CaseFileDialog caseFile={caseFileOf(desk.drawers, drawers.reading)} onClose={() => act({ type: "back" })} />
    </section>
  );
}

