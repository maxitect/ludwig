"use client";

import { scaleLinear } from "d3-scale";
import { useState } from "react";
import { HEAT_WEEKS } from "@/config/casebook";
import type { CasebookChartData } from "@/lib/data/casebook-charts";
import {
  ChartFrame,
  DataTable,
  LABEL_PX,
  Tip,
  useIntro,
  useTip,
  useWidth,
} from "./chart-parts";
import { heatCells, longDay, plural, shortMonth } from "./chart-model";

/** The dashboard's heatmap, and the book page's (T249): smaller cells, so its labels are 15 px on the printed page. */
const LAYOUTS = {
  dashboard: { CELL: 16, PITCH: 20, LEFT: 34, TOP: 18, month: 11, size: 10 },
  page: { CELL: 8.6, PITCH: 10.8, LEFT: 40, TOP: 24, month: 15, size: 15 },
} as const;
/** A bold uppercase display letter's advance, in ems, generous so a month label never runs off the chart. */
const LETTER_EM = 0.8;
/** The same for the weekday gutter, wide enough for "MON" and a clear gap before the first column. */
const GUTTER_EM = 1.05;

/**
 * The dashboard's labels are `LABEL_PX` on screen at any width: the label size in the chart's own units, and the gutter
 * and head room it needs, follow the chart's measured width. The gutter holds "MON", so the width depends on the size;
 * the size is solved for both at once.
 */
function dashboardLabels(width: number) {
  const { CELL, PITCH, LEFT, TOP, month, size } = LAYOUTS.dashboard;
  if (!width) return { CELL, PITCH, LEFT, TOP, month, size };
  const cells = HEAT_WEEKS * PITCH;
  const gutter = (units: number) => Math.ceil(3 * GUTTER_EM * units) + 8;
  const units = (LABEL_PX * (cells + 8)) / (width - 3 * GUTTER_EM * LABEL_PX);
  return { CELL, PITCH, LEFT: gutter(units), TOP: Math.ceil(units * 1.6), month: Math.ceil(units), size: units };
}
const WEEKDAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];

const inner = scaleLinear().domain([0, 4]).range([0.35, 1]).clamp(true);

export function ActivityChart({
  charts,
  currentStreak,
  layout = "dashboard",
}: {
  charts: CasebookChartData;
  currentStreak: number;
  layout?: keyof typeof LAYOUTS;
}) {
  const { frame, tip, show, hide } = useTip();
  const width = useWidth(frame);
  const { CELL, PITCH, LEFT, TOP, month, size } = layout === "dashboard" ? dashboardLabels(width) : LAYOUTS.page;
  const WIDTH = LEFT + HEAT_WEEKS * PITCH;
  const HEIGHT = TOP + 7 * PITCH;
  const cells = heatCells(charts, currentStreak);
  const [active, setActive] = useState(cells.length - 1);
  const intro = useIntro<SVGSVGElement>();
  const total = cells.reduce((sum, { solves }) => sum + solves, 0);

  const label = (cell: (typeof cells)[number]) =>
    `${longDay(cell.day)}: ${cell.solves === 0 ? "no solves" : plural(cell.solves, "solve")}${cell.inStreak ? ", in your current streak" : ""}`;

  const move = (event: React.KeyboardEvent<SVGGElement>, index: number) => {
    const step =
      { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key] ??
      0;
    if (!step) return;
    event.preventDefault();
    const next = Math.min(cells.length - 1, Math.max(0, index + step));
    setActive(next);
    const node = event.currentTarget.parentElement?.children[next];
    if (node instanceof SVGElement) node.focus();
  };

  return (
    <ChartFrame id="chart-activity" question="Have I been showing up?">
      <div ref={frame} className="relative">
        <svg
          ref={intro}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full"
          role="group"
          aria-label={`Solves per day over the last ${HEAT_WEEKS} weeks: ${plural(total, "solve")}. Use the arrow keys to move between days.`}
        >
          {WEEKDAY_LABELS.map((name, row) => (
            <text
              key={row}
              x={0}
              y={TOP + row * PITCH + (layout === "page" ? CELL - 3 : CELL / 2 + size * 0.35)}
              fontSize={size}
              className="fill-muted-foreground font-display font-bold uppercase"
            >
              {name}
            </text>
          ))}
          {cells
            .filter(
              ({ row, day, week }) =>
                row === 0 &&
                day.slice(8) <= "07" &&
                LEFT + week * PITCH + shortMonth(day).length * size * LETTER_EM <= WIDTH,
            )
            .map(({ week, day }) => (
              <text
                key={day}
                x={LEFT + week * PITCH}
                y={month}
                fontSize={size}
                className="fill-muted-foreground font-display font-bold uppercase"
              >
                {shortMonth(day)}
              </text>
            ))}
          <g>
            {cells.map((cell, index) => {
              const x = LEFT + cell.week * PITCH;
              const y = TOP + cell.row * PITCH;
              const size = CELL * inner(cell.solves);
              const text = label(cell);
              return (
                <g
                  key={cell.day}
                  role="img"
                  aria-label={text}
                  tabIndex={index === active ? 0 : -1}
                  onFocus={(event) => {
                    setActive(index);
                    show(event.currentTarget, text);
                  }}
                  onBlur={hide}
                  onPointerEnter={(event) => show(event.currentTarget, text)}
                  onPointerLeave={hide}
                  onKeyDown={(event) => move(event, index)}
                  className="outline-none focus-visible:[&>rect:first-child]:stroke-ring"
                >
                  <rect
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    strokeWidth={2}
                    className={
                      cell.inStreak
                        ? "fill-transparent stroke-primary"
                        : "fill-transparent stroke-grid-blue ink:stroke-muted"
                    }
                  />
                  {cell.solves > 0 && (
                    <rect
                      x={x + (CELL - size) / 2}
                      y={y + (CELL - size) / 2}
                      width={size}
                      height={size}
                      data-pop={`${x + CELL / 2},${y + CELL / 2}`}
                      className="fill-foreground"
                    />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        <Tip tip={tip} />
      </div>
      <Legend />
      <DataTable
        caption="Solves per day"
        head={["Day", "Solves", "In current streak"]}
        rows={cells
          .filter(({ solves }) => solves > 0)
          .map(({ day, solves, inStreak }) => [
            day,
            solves,
            inStreak ? "yes" : "no",
          ])}
      />
    </ChartFrame>
  );
}

function Legend() {
  return (
    <ul
      aria-hidden="true"
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold"
    >
      <li className="flex items-center gap-1.5">
        <span className="size-3 border-2 border-grid-blue ink:border-muted" />
        No solves
      </li>
      <li className="flex items-center gap-1.5">
        <span className="grid size-3 place-items-center border-2 border-grid-blue ink:border-muted">
          <span className="size-1 bg-foreground" />
        </span>
        <span className="grid size-3 place-items-center border-2 border-grid-blue ink:border-muted">
          <span className="size-2 bg-foreground" />
        </span>
        More solves, bigger square
      </li>
      <li className="flex items-center gap-1.5">
        <span className="size-3 border-2 border-primary" />
        Current streak
      </li>
    </ul>
  );
}
