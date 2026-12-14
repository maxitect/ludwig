"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ViewSwitch } from "@/components/desk/view-switch";
import { Button } from "@/components/ui/button";
import { PAGE_PX } from "@/config/casebook";
import { cn } from "@/utils/cn";
import { FALL_BACK, pagesOf, stopCount, stopOfPage, TURN_MS } from "./book-model";
import { type BookQuads, useBookStage } from "./book-stage-context";

type Quad = BookQuads["left"];

/** The homography from the page's CSS box to the quad it lies on in the canvas, as a CSS `matrix3d`. */
function matrixFor(quad: Quad) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  const [dx1, dx2, dy1, dy2] = [x1 - x2, x3 - x2, y1 - y2, y3 - y2];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const [w, H] = [PAGE_PX.width, PAGE_PX.height];
  const a = (x1 - x0 + g * x1) / w;
  const b = (x3 - x0 + h * x3) / H;
  const d = (y1 - y0 + g * y1) / w;
  const e = (y3 - y0 + h * y3) / H;
  return `matrix3d(${a},${d},0,${g / w},${b},${e},0,${h / H},0,0,1,0,${x0},${y0},0,1)`;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** A pointer drag turns a page only from its outer edge; elsewhere a mouse drag selects text. */
const EDGE = 0.14;

/**
 * The Casebook's printed pages, server-rendered once and laid out by CSS: the 2D Casebook in normal flow, or, where a
 * scene shows (`book:`), the pages of the book in it. On `/casebook` each visible page sits on its quad of the open
 * spread with a `matrix3d`, in a layer above the canvas, and only its opacity changes; it is the region the book turns
 * in, by pointer, touch, keys and the Previous / Next pair. On the Desk's URLs the pages are laid out (so they can be
 * painted) but not shown, inert and out of the accessibility tree. In Firefox each page carries a no-op `filter`, so
 * WebRender rasters it flat and then warps it: under a projective `matrix3d` alone it tears the text (T249).
 */
export function BookStage({ pages }: { pages: { key: string; title: string; node: ReactNode }[] }) {
  const stage = useBookStage();
  const { route, setKeys, view, stop, turning, quads, canvas, motionRef, wakeRef, go, grab, lift, leave } = stage;
  const region = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<CSSProperties | null>(null);
  const keys = pages.map(({ key }) => key).join(" ");
  const open = route === "casebook";
  const held = open && view !== null && quads !== null;
  const shown = view ? pagesOf(view, stop) : [];
  const stops = view ? stopCount(view, pages.length) : 0;

  useEffect(() => setKeys(keys.split(" ")), [keys, setKeys]);

  /** Focus entering a page off the spread turns the book to it. */
  const toFocus = useCallback(
    (target: EventTarget | null) => {
      if (!held || !view || !(target instanceof Element)) return;
      const page = target.closest("[data-book-page]");
      const index = page ? pages.findIndex(({ key }) => key === page.getAttribute("data-book-page")) : -1;
      if (index >= 0 && !pagesOf(view, stop).includes(index)) go(stopOfPage(view, index));
    },
    [held, view, stop, pages, go],
  );

  /** Focus can move on while a page turns; once the turn settles, the book follows it. */
  useEffect(() => {
    if (!turning) toFocus(document.activeElement);
  }, [turning, stop, toFocus]);

  /**
   * The region over the canvas, placed from a `ResizeObserver` (its first call comes after layout), never in the
   * commit: the route's commit is in the pick-up's first frames, and reading boxes there forced a layout (T250).
   */
  useEffect(() => {
    const parent = region.current?.closest<HTMLElement>("main[data-stage]");
    if (!canvas || !parent || !open) {
      setBox(null);
      return;
    }
    const place = () => {
      const [c, p] = [canvas.getBoundingClientRect(), parent.getBoundingClientRect()];
      setBox({ left: c.left - p.left, top: c.top - p.top, width: c.width, height: c.height });
    };
    const observer = new ResizeObserver(place);
    observer.observe(canvas);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [canvas, open]);

  const drag = useRef<{ x: number; width: number; forward: boolean | null; id: number } | null>(null);
  const width = quads ? Math.abs(quads.right[1][0] - quads.right[0][0]) : 0;
  /** The left and right edges of what is in frame: the spread on the desk, the one page at the easel. */
  const outer = (q: BookQuads) => {
    if (view === "desk") return [q.left[0][0], q.right[1][0]];
    const page = stop % 2 === 0 ? q.left : q.right;
    return [page[0][0], page[1][0]];
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!held || !quads || !region.current) return;
    if ((event.target as HTMLElement).closest("button")) return;
    const x = event.clientX - region.current.getBoundingClientRect().left;
    const [left, right] = outer(quads);
    const edge = x < left + EDGE * width || x > right - EDGE * width;
    if (event.pointerType === "mouse" && !edge) {
      drag.current = { x: event.clientX, width, forward: false, id: -1 };
      return;
    }
    drag.current = { x: event.clientX, width, forward: null, id: event.pointerId };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const m = motionRef.current;
    if (d.forward === null) {
      if (Math.abs(dx) < 8) return;
      if (!grab(m.from + (dx < 0 ? 1 : -1))) {
        drag.current = null;
        return;
      }
      d.forward = dx < 0;
      const rect = region.current!.getBoundingClientRect();
      m.corner = ((event.clientY - rect.top) / rect.height - 0.5) * -0.8;
      region.current?.setPointerCapture(event.pointerId);
    }
    m.q = clamp((d.forward ? -dx : dx) / (d.width * 1.3));
    wakeRef.current();
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !quads || !view) return;
    const m = motionRef.current;
    if (d.id === -1 || d.forward === null) {
      if (Math.abs(event.clientX - d.x) > 8 || window.getSelection()?.toString()) return;
      if ((event.target as HTMLElement).closest("a, button, [tabindex]:not([data-book-region])")) return;
      const x = event.clientX - region.current!.getBoundingClientRect().left;
      const [left, right] = outer(quads);
      const middle = view === "desk" ? (quads.left[1][0] + quads.right[0][0]) / 2 : (left + right) / 2;
      const half = view === "desk" ? width / 2 : 0;
      if (x > middle + half) go(m.from + 1);
      else if (x < middle - half) go(m.from - 1);
      return;
    }
    m.dragging = false;
    if (m.q < FALL_BACK) {
      Object.assign(m, { from: m.to, to: m.from, q: 1 - m.q, bend: -m.bend });
    }
    m.started = performance.now() - m.q * TURN_MS;
    wakeRef.current();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[event.key];
    if (!step || !held) return;
    event.preventDefault();
    go(stop + step);
  };

  const pageStyle = (index: number): CSSProperties | undefined => {
    if (!held || !quads) return open ? undefined : { opacity: 0 };
    const visible = shown.includes(index) && !turning;
    return {
      transform: matrixFor(index % 2 === 0 ? quads.left : quads.right),
      opacity: visible ? 1 : 0,
      pointerEvents: visible ? "auto" : "none",
    };
  };

  const label = shown.map((index) => pages[index]?.title).filter(Boolean).join(" and ");

  return (
    <div
      ref={region}
      data-book-region
      data-book-held={held || undefined}
      data-book-stop={held ? stop : undefined}
      data-book-turning={held ? turning : undefined}
      data-book-leaf={held ? stage.leafTurning : undefined}
      data-book-painted={view ? stage.painted : undefined}
      data-book-lift={lift ?? undefined}
      role={open ? "region" : undefined}
      aria-label={open ? "The Casebook" : undefined}
      aria-describedby={held ? "casebook-keys" : undefined}
      aria-hidden={open ? undefined : true}
      inert={!open}
      tabIndex={held ? 0 : undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onFocus={(event) => toFocus(event.target)}
      style={held ? box ?? undefined : undefined}
      className={cn(
        "outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        open
          ? "grid gap-6 lg:grid-cols-2 book:absolute book:z-10 book:block book:touch-pan-y book:overflow-hidden"
          : "hidden book:pointer-events-none book:absolute book:top-0 book:left-0 book:block book:opacity-0",
        open && !held && "book:pointer-events-none book:opacity-0",
      )}
    >
      {pages.map(({ key, node }, index) => (
        <div
          key={key}
          ref={(element) => {
            stage.pagesRef.current[index] = element;
          }}
          style={pageStyle(index)}
          className="book:absolute book:top-0 book:left-0 book:origin-top-left supports-[-moz-appearance:none]:book:[filter:contrast(1.0001)] [&_[data-book-page]]:select-text"
        >
          {node}
        </div>
      ))}
      {held && (
        <>
          <p id="casebook-keys" className="sr-only">
            The arrow keys and Page Up and Page Down turn the pages. Showing {label}, {stop + 1} of {stops}.
          </p>
          <div className="absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] flex flex-col-reverse items-start gap-2 sm:flex-row">
            <Button variant="secondary" size="sm" className="pointer-coarse:h-11 pointer-coarse:min-w-11" disabled={turning} onClick={leave}>
              Put down
            </Button>
            <ViewSwitch to="flat" />
          </div>
          <div className="absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2">
            <Button variant="secondary" size="sm" className="pointer-coarse:h-11 pointer-coarse:min-w-11" disabled={stop === 0 || turning} onClick={() => go(stop - 1)}>
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="pointer-coarse:h-11 pointer-coarse:min-w-11"
              disabled={stop >= stops - 1 || turning}
              onClick={() => go(stop + 1)}
            >
              Next
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
