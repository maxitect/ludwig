"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn } from "@/utils/cn";
import type { AttemptState, Payload, WrongPart } from "./schema";

type Mark = AttemptState["marks"][number]["mark"];
type Item = Payload["categories"][number]["items"][number];
type Placed = { item: Item; category: number };

export type MarkGridProps = {
  categories: Payload["categories"];
  marks: ReadonlyMap<string, Mark>;
  /** Category pairs the last Check named as wrong: every cell of the pair is framed. */
  wrongParts?: ReadonlyArray<WrongPart>;
  onCycle: (columnItem: Item, rowItem: Item, next: Mark | undefined) => void;
};

export const markKey = (itemAId: string, itemBId: string) =>
  `${itemAId}|${itemBId}`;

const NEXT: Record<Mark | "blank", Mark | undefined> = {
  blank: "no",
  no: "yes",
  yes: undefined,
};

const SYMBOL: Record<Mark, string> = { no: "✕", yes: "●" };

const CELL = "size-(--mg-cell) shrink-0";

/**
 * The staircase of every pair of categories: columns are the items of every category but the last, rows the items of every
 * category but the first, and a cell exists only where the column's category comes before the row's.
 * Space or Enter cycles a cell through blank, no and yes; the arrow keys move between cells.
 */
export function MarkGrid({ categories, marks, wrongParts, onCycle }: MarkGridProps) {
  const columns: Placed[] = categories
    .slice(0, -1)
    .flatMap(({ position, items }) =>
      items.map((item) => ({ item, category: position })),
    );
  const rows: Placed[] = categories
    .slice(1)
    .flatMap(({ position, items }) =>
      items.map((item) => ({ item, category: position })),
    );
  const isWrong = (row: number, col: number) =>
    !!wrongParts?.some(
      ({ first, second }) =>
        first === columns[col].category && second === rows[row].category,
    );
  const exists = (row: number, col: number) =>
    row >= 0 &&
    col >= 0 &&
    row < rows.length &&
    col < columns.length &&
    columns[col].category < rows[row].category;
  const [active, setActive] = useState({ row: 0, col: 0 });
  const gridRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => {
    const focused = document.activeElement;
    if (focused && gridRef.current?.contains(focused)) {
      cellRefs.current.get(`${active.row},${active.col}`)?.focus();
    }
  }, [active]);

  const stateOf = (row: number, col: number) =>
    marks.get(markKey(columns[col].item.id, rows[row].item.id)) ?? "blank";

  const cycle = (row: number, col: number) =>
    onCycle(
      columns[col].item,
      rows[row].item,
      NEXT[stateOf(row, col)],
    );

  const move = (rowStep: number, colStep: number) => {
    let row = active.row + rowStep;
    let col = active.col + colStep;
    while (
      row >= 0 &&
      col >= 0 &&
      row < rows.length &&
      col < columns.length &&
      !exists(row, col)
    ) {
      row += rowStep;
      col += colStep;
    }
    if (exists(row, col)) setActive({ row, col });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const steps: Partial<Record<string, [number, number]>> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      move(...step);
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      cycle(active.row, active.col);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      onCycle(columns[active.col].item, rows[active.row].item, undefined);
    }
  };

  const rowStart = (row: number) =>
    row === 0 || rows[row].category !== rows[row - 1].category;

  return (
    <div style={{ "--mg-cell": `min(2.25rem, calc((var(--board-h, 100000px) - 4px - var(--mg-band)) / ${rows.length}), calc((var(--board-w, 100000px) - 4px - var(--mg-band)) / ${columns.length}))` } as CSSProperties}
      className="print:[--mg-cell:1.5rem]! print:[--mg-band:7rem] [--mg-band:8rem] panel:[--mg-band:6rem] panel:mx-auto w-fit max-w-full overflow-x-auto border-2 border-border bg-paper text-ink shadow-[3px_3px_0_var(--cast)]">
      <div
        ref={gridRef}
        role="grid"
        aria-label="Logic grid"
        aria-describedby="logic-grid-help"
        className="flex w-max flex-col"
        onKeyDown={onKeyDown}
      >
        <div role="row" className="flex">
          <div role="columnheader" aria-label="Items" className="w-(--mg-band) shrink-0" />
          {columns.map(({ item, category }, col) => (
            <div
              key={item.id}
              role="columnheader"
              className={cn(
                CELL,
                "flex h-(--mg-band) items-end justify-start border-l border-ink pb-1",
                (col === 0 || columns[col - 1].category !== category) &&
                  "border-l-2",
              )}
            >
              <span className="font-display text-sm font-bold uppercase panel:text-xs print:text-xs print:leading-none [writing-mode:vertical-rl] rotate-180">
                {item.label}
              </span>
            </div>
          ))}
        </div>
        {rows.map(({ item }, row) => (
          <div
            key={item.id}
            role="row"
            className={cn("flex", rowStart(row) && "border-t-2 border-ink")}
          >
            <div
              role="rowheader"
              className="flex h-(--mg-cell) w-(--mg-band) shrink-0 items-center px-2 font-display text-sm font-bold uppercase panel:px-1 panel:text-xs panel:leading-none print:px-1 print:text-xs print:leading-none"
            >
              {item.label}
            </div>
            {columns.map((column, col) => {
              if (!exists(row, col)) {
                return (
                  <div
                    key={column.item.id}
                    aria-hidden
                    className={cn(CELL, "bg-paper-shade")}
                  />
                );
              }
              const state = stateOf(row, col);
              const isActive = active.row === row && active.col === col;
              const wrong = isWrong(row, col);
              return (
                <div
                  key={column.item.id}
                  ref={(node) => {
                    const id = `${row},${col}`;
                    if (node) cellRefs.current.set(id, node);
                    else cellRefs.current.delete(id);
                  }}
                  role="gridcell"
                  tabIndex={isActive ? 0 : -1}
                  aria-label={`${column.item.label} × ${item.label}: ${state}${wrong ? ", in a pair of categories that is wrong" : ""}`}
                  data-active={isActive}
                  className={cn(
                    CELL,
                    "relative flex cursor-pointer select-none items-center justify-center border-b border-l border-ink font-display text-xl font-bold outline-0 data-[active=true]:outline-2 data-[active=true]:-outline-offset-2 data-[active=true]:outline-ring",
                    (col === 0 || columns[col - 1].category !== column.category) &&
                      "border-l-2",
                    state === "yes" && "text-ludwig-red",
                  )}
                  onFocus={() => setActive({ row, col })}
                  onClick={() => {
                    setActive({ row, col });
                    cycle(row, col);
                  }}
                >
                  {wrong && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 border-2 border-dashed border-ludwig-red"
                    />
                  )}
                  <span aria-hidden>{state === "blank" ? "" : SYMBOL[state]}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
