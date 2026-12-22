"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "@/utils/cn";
import { BoardCell, PanelCell, SolveLayout, capWidth } from "../_shared/solve-layout";
import type { SolverProps } from "../solver-types";
import { runsOf } from "./derive";
import type * as schema from "./schema";

type Mark = schema.Mark;

const CYCLE: readonly (Mark | undefined)[] = [undefined, "fill", "cross"];
const GUIDE = 5;
/** Shared with the corner spacer, whose `ch` width must match the row clues'. 14px is the legibility floor. */
const CLUE_TYPE = "font-display text-sm font-bold tabular-nums";
const ARROWS: Partial<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

const clueText = (clue: readonly number[]) =>
  clue.length ? clue.join(" ") : "none";
const sameRuns = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((run, i) => run === b[i]);
const nextMark = (mark: Mark | undefined) =>
  CYCLE[(CYCLE.indexOf(mark) + 1) % CYCLE.length];

/** Ink lines under and to the right of a cell, doubled on every fifth line so a long clue can be counted off. */
function lines(row: number, col: number, rows: number, cols: number) {
  const right = (col + 1) % GUIDE === 0 && col + 1 < cols ? 2 : 1;
  const below = (row + 1) % GUIDE === 0 && row + 1 < rows ? 2 : 1;
  return [
    `inset -${right}px 0 0 var(--color-ink)`,
    `inset 0 -${below}px 0 var(--color-ink)`,
    row === 0 && "inset 0 1px 0 var(--color-ink)",
    col === 0 && "inset 1px 0 0 var(--color-ink)",
  ]
    .filter(Boolean)
    .join(", ");
}

function Clue({
  clue,
  satisfied,
  active,
  vertical,
  label,
  width,
}: {
  clue: readonly number[];
  satisfied: boolean;
  active: boolean;
  vertical?: boolean;
  label: string;
  width?: string;
}) {
  return (
    <div
      role={vertical ? "columnheader" : "rowheader"}
      aria-label={`${label}, clue ${clueText(clue)}${satisfied ? ", complete" : ""}`}
      data-satisfied={satisfied}
      style={{ width }}
      className={cn(
        CLUE_TYPE,
        "flex gap-[0.3em] leading-tight",
        vertical
          ? "min-w-0 flex-1 flex-col items-center justify-end py-[0.3em]"
          : "shrink-0 flex-row items-center justify-end px-[0.3em]",
        satisfied && "text-ink-soft",
        // A struck-through 0 reads as a letter.
        satisfied && clue.length > 0 && "line-through decoration-2",
        active && "bg-paper-shade",
      )}
    >
      {(clue.length ? clue : [0]).map((run, i) => (
        <span key={i} aria-hidden>
          {run}
        </span>
      ))}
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
}: SolverProps<typeof schema>) {
  const { rows, cols, rowClues, colClues } = payload;
  const [marks, setMarks] = useState<ReadonlyMap<number, Mark>>(
    () =>
      new Map(
        (initialState?.marks ?? [])
          .filter(({ row, col }) => row < rows && col < cols)
          .map(({ row, col, mark }) => [row * cols + col, mark]),
      ),
  );
  const marksRef = useRef(marks);
  const [cursor, setCursor] = useState({ row: 0, col: 0 });
  const helpId = useId();
  const cellRefs = useRef(new Map<number, HTMLDivElement>());
  const focusCursor = useRef(false);
  const checkOnEntry = useRef(false);
  const drag = useRef<{
    value: Mark | undefined;
    row: number;
    col: number;
    axis: "row" | "col" | null;
    last: number;
  } | null>(null);

  const rowSatisfied = useMemo(
    () =>
      rowClues.map((clue, row) =>
        sameRuns(
          runsOf(
            Array.from({ length: cols }, (_, col) => marks.get(row * cols + col) === "fill"),
          ),
          clue,
        ),
      ),
    [rowClues, marks, cols],
  );
  const colSatisfied = useMemo(
    () =>
      colClues.map((clue, col) =>
        sameRuns(
          runsOf(
            Array.from({ length: rows }, (_, row) => marks.get(row * cols + col) === "fill"),
          ),
          clue,
        ),
      ),
    [colClues, marks, rows, cols],
  );
  const complete = rowSatisfied.every(Boolean) && colSatisfied.every(Boolean);
  const done = rowSatisfied.filter(Boolean).length + colSatisfied.filter(Boolean).length;

  useEffect(() => {
    registerCheck(() =>
      complete
        ? {
            shaded: [...marks].flatMap(([index, mark]) =>
              mark === "fill"
                ? [{ row: Math.floor(index / cols), col: index % cols }]
                : [],
            ),
          }
        : null,
    );
  }, [registerCheck, complete, marks, cols]);

  useEffect(() => {
    if (checkOnEntry.current) {
      checkOnEntry.current = false;
      if (complete) requestCheck?.();
    }
  }, [marks, complete, requestCheck]);

  useEffect(() => {
    if (!focusCursor.current) return;
    cellRefs.current.get(cursor.row * cols + cursor.col)?.focus();
  }, [cursor, cols]);

  function paint(indices: readonly number[], mark: Mark | undefined) {
    if (solved) return;
    const changed = indices.filter((index) => marksRef.current.get(index) !== mark);
    if (!changed.length) return;
    const next = new Map(marksRef.current);
    for (const index of changed) {
      if (mark) next.set(index, mark);
      else next.delete(index);
    }
    marksRef.current = next;
    setMarks(next);
    checkOnEntry.current = mark === "fill";
    onStateChange({
      marks: [...next]
        .sort(([a], [b]) => a - b)
        .map(([at, value]) => ({
          row: Math.floor(at / cols),
          col: at % cols,
          mark: value,
        })),
    });
  }

  const set = (index: number, mark: Mark | undefined) => paint([index], mark);

  const cellOf = (target: EventTarget | Element | null) => {
    const node = (target as Element | null)?.closest<HTMLElement>("[data-index]");
    return node ? Number(node.dataset.index) : null;
  };

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (solved || (event.pointerType === "mouse" && event.button !== 0)) return;
    const index = cellOf(event.target);
    if (index === null) return;
    const row = Math.floor(index / cols);
    const col = index % cols;
    const value = nextMark(marksRef.current.get(index));
    drag.current = { value, row, col, axis: null, last: index };
    focusCursor.current = false;
    setCursor({ row, col });
    set(index, value);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    const hovered = document.elementFromPoint(event.clientX, event.clientY);
    const index = cellOf(hovered);
    if (index === null || index === current.last) return;
    const row = Math.floor(index / cols);
    const col = index % cols;
    const axis =
      current.axis ??
      (Math.abs(row - current.row) > Math.abs(col - current.col) ? "col" : "row");
    current.axis = axis;
    const step = axis === "row" ? 1 : cols;
    const end = axis === "row" ? current.row * cols + col : row * cols + current.col;
    if (end === current.last) return;
    const direction = end > current.last ? step : -step;
    const run: number[] = [];
    for (let at = current.last + direction; ; at += direction) {
      run.push(at);
      if (at === end) break;
    }
    current.last = end;
    paint(run, current.value);
  }

  const endDrag = () => {
    drag.current = null;
  };

  function onKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { row, col } = cursor;
    const index = row * cols + col;
    const current = marksRef.current.get(index);
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      focusCursor.current = true;
      setCursor({
        row: Math.min(rows - 1, Math.max(0, row + arrow[0])),
        col: Math.min(cols - 1, Math.max(0, col + arrow[1])),
      });
    } else if (event.key === " ") {
      event.preventDefault();
      set(index, current === "fill" ? undefined : "fill");
    } else if (event.key.toLowerCase() === "x") {
      event.preventDefault();
      set(index, current === "cross" ? undefined : "cross");
    } else if (event.key === "Enter") {
      event.preventDefault();
      set(index, nextMark(current));
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      set(index, undefined);
    }
  }

  const rowClueChars = Math.max(
    ...rowClues.map((clue) => clue.join("").length + (clue.length - 1) * 0.4),
    1,
  );
  const clueWidth = `calc(${rowClueChars}ch + 0.8em)`;
  const clueBand = Math.max(1.5, Math.max(...colClues.map((clue) => clue.length)) * 1.5 + 0.25);
  const cellFit = `(var(--board-h, 100000px) - ${clueBand}rem - 1rem) / ${rows}`;

  return (
    <SolveLayout className="flex flex-col gap-4">
      <BoardCell>
      <div
        className="paper-sheet mx-auto w-full p-2 select-none"
        style={{
          maxWidth: `min(calc(${capWidth(cols, 2.25)} + ${clueWidth} + 1rem), calc(${cols} * (${cellFit}) + ${clueWidth} + 1rem))`,
        }}
      >
        <div
          role="grid"
          aria-label="Nonogram grid"
          aria-describedby={helpId}
          aria-disabled={solved}
          data-solved={solved ? "true" : undefined}
          className="flex w-full flex-col touch-none"
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div role="row" className="flex" style={{ minHeight: "1.5rem" }}>
            <div
              aria-hidden
              style={{ width: clueWidth }}
              className={cn(CLUE_TYPE, "shrink-0")}
            />
            {colClues.map((clue, col) => (
              <Clue
                key={col}
                clue={clue}
                vertical
                label={`Column ${col + 1}`}
                satisfied={colSatisfied[col]}
                active={cursor.col === col && !solved}
              />
            ))}
          </div>
          {rowClues.map((clue, row) => (
            <div key={row} role="row" className="flex">
              <Clue
                clue={clue}
                width={clueWidth}
                label={`Row ${row + 1}`}
                satisfied={rowSatisfied[row]}
                active={cursor.row === row && !solved}
              />
              {Array.from({ length: cols }, (_, col) => {
                const index = row * cols + col;
                const mark = marks.get(index);
                const isCursor = cursor.row === row && cursor.col === col;
                return (
                  <div
                    key={index}
                    ref={(node) => {
                      if (node) cellRefs.current.set(index, node);
                      else cellRefs.current.delete(index);
                    }}
                    role="gridcell"
                    data-index={index}
                    data-mark={mark ?? "empty"}
                    tabIndex={isCursor ? 0 : -1}
                    aria-disabled={solved}
                    aria-label={[
                      `Row ${row + 1}, column ${col + 1}`,
                      `row clue ${clueText(clue)}`,
                      `column clue ${clueText(colClues[col])}`,
                      mark ?? "empty",
                    ].join(", ")}
                    style={{
                      boxShadow: solved ? undefined : lines(row, col, rows, cols),
                    }}
                    className="relative aspect-square min-w-0 flex-1 cursor-pointer bg-paper outline-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    onFocus={() => {
                      focusCursor.current = true;
                      setCursor({ row, col });
                    }}
                  >
                    {mark === "fill" && (
                      <span
                        aria-hidden
                        className={cn(
                          "absolute bg-ink",
                          solved ? "inset-0" : "inset-[2px]",
                        )}
                      />
                    )}
                    {mark === "cross" && !solved && (
                      <svg
                        aria-hidden
                        viewBox="0 0 10 10"
                        className="absolute inset-0 size-full"
                      >
                        <path
                          d="M2.5 2.5L7.5 7.5M7.5 2.5L2.5 7.5"
                          className="stroke-ink-soft"
                          strokeWidth={0.9}
                        />
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      </BoardCell>
      <p id={helpId} className="sr-only">
        Move with the arrow keys. Press Space to fill a cell, X to cross it as
        empty, Backspace to clear it, or Enter to cycle through filled,
        crossed and empty. Each cell reads out its row clue and column clue.
        Tap or click a cell to cycle it, and drag along a line to paint a
        run. The grid is checked when every row and column is done.
      </p>
      <PanelCell>
      <p role="status" aria-live="polite" className="font-display text-sm uppercase">
        {done} of {rows + cols} rows and columns done
      </p>
      </PanelCell>
    </SolveLayout>
  );
}
