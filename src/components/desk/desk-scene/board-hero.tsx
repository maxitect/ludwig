"use client";

import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DeskSeason } from "@/config/season";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/utils/cn";
import { useDeskShape } from "@/utils/use-desk-shape";
import { useReduceMotion } from "@/utils/use-reduce-motion";
import { boardReducer, initialBoard, pagesOf } from "./board-model";
import { SceneBoundary, useLazyScene } from "./lazy-scene";
import { BLANK, type Desk, TRAIL, trailLine, trailWords } from "./model";
import { useStageRouteOf } from "@/components/casebook/book-stage-context";

type CanvasProps = React.ComponentProps<typeof import("./board-canvas").default>;

const loadScene = () => import("./board-canvas");

const linkKey = (group: number, card: number) => `${group}:${card}`;

const listLinkClass =
  "block truncate py-3 text-sm leading-5 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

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

/**
 * The Desk's hero on phones: the player's groups as cards pinned to a drawing board on an easel. It renders a labelled
 * list of real links per group, which the scene presents; the WebGL chunk loads only once the hero is displayed (under
 * `sm`, with scripting and motion, `board:` in `globals.css`), after hydration. Until its first frame the lists show.
 * Taking a card adds a history entry, so the system back gesture puts it back. If WebGL fails the hero marks itself
 * failed, with the reason in `data-desk-failed`, and the page's shelves come back.
 */
export function BoardHero({ desk, season }: { desk: Desk; season: DeskSeason }) {
  const reduceMotion = useReduceMotion();
  const inShape = useDeskShape() === "portrait";
  const casebook = useStageRouteOf() === "casebook";
  const hero = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const lists = useRef<HTMLDivElement>(null);
  const links = useRef(new Map<string, HTMLAnchorElement>());
  const pushed = useRef(false);
  const swipe = useRef<number | null>(null);
  const { Scene, failed, sceneFailed, contextLost } = useLazyScene<CanvasProps>(hero, loadScene, reduceMotion || !inShape);
  const [clear, setClear] = useState(0);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(false);
  const [anchors, setAnchors] = useState("");
  const [board, dispatch] = useReducer(boardReducer, desk, initialBoard);
  const showScene = Scene !== null && !reduceMotion && !failed;
  const live = showScene && ready && !casebook;
  const group = desk.piles[board.group];
  const pages = group ? pagesOf(group.sheets.length) : 1;
  const held = group && board.held !== null ? group.sheets[board.held] : null;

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
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const take = useCallback(
    (card: number, to?: number) => {
      if (board.held === null && !pushed.current) {
        window.history.pushState(null, "", window.location.href);
        pushed.current = true;
      }
      dispatch({ type: "take", card, group: to });
    },
    [board.held],
  );
  const putBack = useCallback(() => {
    dropEntry();
    dispatch({ type: "putBack" });
  }, [dropEntry]);

  /** Turned to landscape the desk takes over, and on `/casebook` the book is in hand: the held card goes back. */
  useEffect(() => {
    if (!inShape || casebook) putBack();
  }, [inShape, casebook, putBack]);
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

  const sides = boardSides(anchors);

  const status =
    held && board.held !== null
      ? `Holding ${held.title}, card ${board.held + 1} of ${group.sheets.length} in ${group.label}.`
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
          crossword page stand at its foot.
        </p>
      )}
      {desk.trail && (
        <p className="sr-only">
          The Snowed-In Case&apos;s file stands on the floor at the easel&apos;s foot,{" "}
          {desk.trail.closed ? "untied and stamped closed" : `tied with red cord: ${trailLine(desk.trail)?.replace(/^First/, "first")}`}.
        </p>
      )}
      <div
        ref={hero}
        data-board-scene={showScene && ready ? "webgl" : "static"}
        data-group={group?.key}
        data-held={board.held ?? undefined}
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
        <div
          ref={lists}
          className={cn(
            "flex h-full flex-col gap-4 overflow-y-auto p-4 pt-14",
            (live || casebook) && "pointer-events-none opacity-0",
          )}
          onFocus={() => setFocused(true)}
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
                  if (live) putBack();
                }}
              >
                {trailWords(desk.trail)}
              </Link>
            </nav>
          )}
        </div>
        {showScene && (
          <div aria-hidden="true" className={cn("absolute inset-0", !ready && "invisible")}>
            <SceneBoundary onError={sceneFailed}>
              <Scene
                desk={desk}
                season={season}
                board={board}
                onReady={markReady}
                onFailed={contextLost}
                onTake={take}
                onNext={next}
                onPrevious={previous}
                onPutBack={putBack}
                onOpen={open}
                onTrail={() => follow(TRAIL)}
                onAnchors={setAnchors}
                clear={clear}
                casebook={casebook}
                ready={ready}
              />
            </SceneBoundary>
          </div>
        )}
        {live && !held && pages > 1 && (
          <>
            <p className="paper-sheet absolute top-3 right-[max(1rem,env(safe-area-inset-right))] px-3 py-1.5 font-display text-xs font-bold tracking-[0.04em] uppercase">
              Board {board.page + 1} of {pages}
            </p>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Previous board"
              className="absolute -translate-y-1/2"
              style={{ left: `max(0.25rem, calc(${sides.left[0]}% - 3.25rem))`, top: `${sides.left[1]}%` }}
              disabled={board.page === 0}
              onClick={() => dispatch({ type: "turn", by: -1 })}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Next board"
              className="absolute -translate-y-1/2"
              style={{ right: `max(0.25rem, calc(${100 - sides.right[0]}% - 3.25rem))`, top: `${sides.right[1]}%` }}
              disabled={board.page === pages - 1}
              onClick={() => dispatch({ type: "turn", by: 1 })}
            >
              <ChevronRight />
            </Button>
          </>
        )}
        <div
          ref={band}
          data-board-band
          className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-center justify-center gap-2 px-2 pb-[env(safe-area-inset-bottom)] *:pointer-events-auto"
        >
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
          {live && !held && desk.piles.length > 1 && (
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
    </section>
  );
}

