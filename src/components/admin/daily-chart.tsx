"use client";

import { max } from "d3-array";
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { useState } from "react";
import {
  ChartFrame,
  DataTable,
  Tip,
  useIntro,
  useTip,
} from "@/components/casebook/chart-parts";
import { longDay, plural } from "@/components/casebook/chart-model";

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 30, left: 34 };

const axisFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const axisDay = (day: string) => axisFormat.format(new Date(`${day}T00:00:00Z`));

type Day = { day: string; starts: number; solves: number };

export function DailyChart({ days }: { days: Day[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const { frame, tip, show, hide } = useTip();
  const intro = useIntro<SVGSVGElement>();

  const x = scaleLinear()
    .domain([0, Math.max(days.length - 1, 1)])
    .range([PAD.left, WIDTH - PAD.right]);
  const top = max(days, ({ starts }) => starts) ?? 1;
  const y = scaleLinear()
    .domain([0, Math.max(top, 4)])
    .nice(4)
    .range([HEIGHT - PAD.bottom, PAD.top]);
  const path = (value: (day: Day) => number) =>
    line<Day>()
      .x((_, i) => x(i))
      .y((day) => y(value(day)))(days) ?? undefined;

  const describe = (i: number) =>
    `${longDay(days[i].day)}: ${plural(days[i].starts, "start")}, ${plural(days[i].solves, "solve")}`;
  const point = (i: number | null, target: Element) => {
    if (i === null) {
      setIndex(null);
      hide();
      return;
    }
    setIndex(i);
    const box = frame.current?.getBoundingClientRect();
    const svg = target.closest("svg")?.getBoundingClientRect();
    if (!box || !svg) return;
    show(target, describe(i), {
      x: svg.left - box.left + (x(i) / WIDTH) * svg.width,
      y: svg.top - box.top + (y(days[i].starts) / HEIGHT) * svg.height - 8,
    });
  };
  const nearest = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const local = ((event.clientX - rect.left) / rect.width) * (WIDTH - PAD.left - PAD.right) + PAD.left;
    return Math.round(Math.min(days.length - 1, Math.max(0, x.invert(local))));
  };
  const labelled = [0, Math.floor((days.length - 1) / 2), days.length - 1];

  return (
    <ChartFrame id="chart-admin-daily" question="How much is played each day?">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 bg-foreground" />
          Starts
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 bg-primary" />
          Solves
        </li>
      </ul>
      <div ref={frame} className="relative">
        <svg
          ref={intro}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          role="group"
          tabIndex={0}
          aria-label="Starts and solves per day. Use the left and right arrow keys to read each day."
          onFocus={(event) => point(index ?? days.length - 1, event.currentTarget)}
          onBlur={() => point(null, document.body)}
          onKeyDown={(event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (!step) return;
            event.preventDefault();
            point(
              Math.min(days.length - 1, Math.max(0, (index ?? days.length - 1) + step)),
              event.currentTarget,
            );
          }}
        >
          {y.ticks(4).map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                strokeWidth={1}
                className="stroke-grid-blue ink:stroke-muted"
              />
              <text
                x={PAD.left - 6}
                y={y(tick) + 4}
                textAnchor="end"
                className="fill-muted-foreground font-display text-[10px] font-bold"
              >
                {tick}
              </text>
            </g>
          ))}
          <path d={path(({ starts }) => starts)} data-draw fill="none" strokeWidth={3} className="stroke-foreground" />
          <path d={path(({ solves }) => solves)} data-draw fill="none" strokeWidth={3} className="stroke-primary" />
          {labelled.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"}
              className="fill-muted-foreground font-display text-[10px] font-bold uppercase"
            >
              {axisDay(days[i].day)}
            </text>
          ))}
          {index !== null && (
            <g aria-hidden="true">
              <line
                x1={x(index)}
                x2={x(index)}
                y1={PAD.top}
                y2={HEIGHT - PAD.bottom}
                strokeWidth={2}
                className="stroke-primary"
              />
              <rect
                x={x(index) - 5}
                y={y(days[index].starts) - 5}
                width={10}
                height={10}
                strokeWidth={2}
                className="fill-foreground stroke-card"
              />
              <rect
                x={x(index) - 5}
                y={y(days[index].solves) - 5}
                width={10}
                height={10}
                strokeWidth={2}
                className="fill-primary stroke-card"
              />
            </g>
          )}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={WIDTH - PAD.left - PAD.right}
            height={HEIGHT - PAD.top - PAD.bottom}
            fill="transparent"
            onPointerMove={(event) => point(nearest(event), event.currentTarget)}
            onPointerLeave={() => point(null, document.body)}
          />
        </svg>
        <Tip tip={tip} />
      </div>
      <DataTable
        caption="Starts and solves per London day"
        head={["Day", "Starts", "Solves"]}
        rows={days.map(({ day, starts, solves }) => [day, starts, solves])}
      />
    </ChartFrame>
  );
}
