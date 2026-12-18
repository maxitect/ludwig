"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { BookStageProvider } from "@/components/casebook/book-stage-context";
import { initialBoard } from "@/components/desk/desk-scene/board-model";
import { type Desk, type DeskPlace, DRAWER_OF, initialDrawers, initialHold } from "@/components/desk/desk-scene/model";

const DeskCanvas = dynamic(() => import("@/components/desk/desk-scene/desk-canvas"), { ssr: false });
const BoardCanvas = dynamic(() => import("@/components/desk/desk-scene/board-canvas"), { ssr: false });

const PLACES: DeskPlace[] = [...(Object.keys(DRAWER_OF) as DeskPlace[]), "under-pad"];

/** Every player's desk before it is theirs: no piles, name, streak or trail, and every drawer shut, empty and unlocked. */
const EMPTY: Desk = {
  name: "",
  piles: [],
  drawers: PLACES.map((place) => ({ place, locked: false, keyed: false, sheets: [], caseFiles: [] })),
  tray: 0,
  solved: 0,
  streak: 0,
  trail: null,
};

const noop = () => {};

type Shot = { scene: "desk" | "easel"; route: "desk" | "casebook"; book: boolean; width: number; height: number; clear: number };

/**
 * Reads the shot from the query once mounted, and marks the frame `data-poster-ready` once the scene has drawn. On the
 * Desk's route the book lies at rest. On the Casebook's the still is the scene without the book, and `book=1` draws it
 * open in hand, from which the script cuts the book's own still (sized to the canvas, so the hero places it).
 */
export function PosterStage() {
  const [shot, setShot] = useState<Shot | null>(null);
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query is only readable after mount
    setShot({
      scene: query.get("scene") === "easel" ? "easel" : "desk",
      route: query.get("route") === "casebook" ? "casebook" : "desk",
      book: query.get("book") === "1",
      width: Number(query.get("width") ?? 1500),
      height: Number(query.get("height") ?? 500),
      clear: Number(query.get("clear") ?? 0),
    });
  }, []);
  if (!shot) return null;
  return (
    <BookStageProvider route={shot.route}>
      <div
        data-poster-ready={ready || undefined}
        style={{ position: "fixed", left: 0, top: 0, zIndex: 100, width: shot.width, height: shot.height }}
      >
        {shot.scene === "desk" ? (
          <DeskCanvas
            desk={EMPTY}
            season={null}
            hold={initialHold(EMPTY)}
            drawers={initialDrawers}
            onReady={markReady}
            onFailed={noop}
            book={shot.route === "desk" || shot.book}
            ready={ready}
            still
            onPickUp={noop}
            onNext={noop}
            onPrevious={noop}
            onPutDown={noop}
            onOpen={noop}
            onFollow={noop}
            onHover={noop}
            onAnchors={noop}
            onPress={noop}
            onRead={noop}
            onLook={noop}
          />
        ) : (
          <BoardCanvas
            desk={EMPTY}
            season={null}
            board={initialBoard(EMPTY)}
            drawers={initialDrawers}
            found={null}
            clear={shot.clear}
            onReady={markReady}
            onFailed={noop}
            book={shot.route === "desk" || shot.book}
            ready={ready}
            still
            onTake={noop}
            onNext={noop}
            onPrevious={noop}
            onPutBack={noop}
            onOpen={noop}
            onTrail={noop}
            onAnchors={noop}
            onLook={noop}
            onPress={noop}
            onRead={noop}
            onTakeFind={noop}
            onOpenFind={noop}
          />
        )}
      </div>
    </BookStageProvider>
  );
}
