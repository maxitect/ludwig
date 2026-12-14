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
import { longDay } from "@/components/casebook/chart-model";
import type { AdminBucket } from "@/config/admin";

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 30, left: 34 };

const axisFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
const monthAxisFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "short",
  year: "numeric",
});
const monthFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "long",
  year: "numeric",
});
const at = (day: string) => new Date(`${day}T00:00:00Z`);

const axisLabel = (day: string, bucket: AdminBucket) =>
  bucket === "month" ? monthAxisFormat.format(at(day)) : axisFormat.format(at(day));
const bucketLabel = (day: string, bucket: AdminBucket) =>
  bucket === "month"
    ? monthFormat.format(at(day))
    : bucket === "week"
      ? `Week of ${longDay(day)}`
      : longDay(day);

export type TimeSeries = { name: string; tone: "foreground" | "primary" };
/** A `null` value is a bucket with no data: the line breaks there. */
export type TimePoint = { day: string; values: (number | null)[] };

const STROKE = { foreground: "stroke-foreground", primary: "stroke-primary" } as const;
const FILL = { foreground: "fill-foreground", primary: "fill-primary" } as const;
const SWATCH = { foreground: "bg-foreground", primary: "bg-primary" } as const;

/**
 * One or two lines over London days, weeks or months. Arrow keys step through the buckets, and a hidden table holds
 * every value. `percent` fixes the axis at 0 to 100 and writes values as percentages.
 */
export function TimeChart({
  id,
  question,
  ariaLabel,
  bucket,
  series,
  points,
  percent = false,
  suffix = percent ? "%" : "",
  caption,
  note,
}: {
  id: string;
  question: string;
  ariaLabel: string;
  bucket: AdminBucket;
  series: TimeSeries[];
  points: TimePoint[];
  percent?: boolean;
  suffix?: string;
  caption: string;
  note?: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const { frame, tip, show, hide } = useTip();
  const intro = useIntro<SVGSVGElement>();
  const unit = (value: number | null) => (value === null ? "no data" : `${value}${suffix}`);

  const x = scaleLinear()
    .domain([0, Math.max(points.length - 1, 1)])
    .range([PAD.left, WIDTH - PAD.right]);
  const highest = (values: TimePoint["values"]) => max(values, (value) => value ?? 0) ?? 0;
  const top = percent ? 100 : (max(points, ({ values }) => highest(values)) ?? 1);
  const y = scaleLinear()
    .domain([0, percent ? 100 : Math.max(top, 4)])
    .nice(4)
    .range([HEIGHT - PAD.bottom, PAD.top]);
  const path = (which: number) =>
    line<TimePoint>()
      .defined(({ values }) => values[which] !== null)
      .x((_, i) => x(i))
      .y(({ values }) => y(values[which] ?? 0))(points) ?? undefined;
  const last = points.length - 1;

  const describe = (i: number) =>
    `${bucketLabel(points[i].day, bucket)}: ${series
      .map(({ name }, which) => `${unit(points[i].values[which])} ${name.toLowerCase()}`)
      .join(", ")}`;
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
      y: svg.top - box.top + (y(highest(points[i].values)) / HEIGHT) * svg.height - 8,
    });
  };
  const nearest = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const local = ((event.clientX - rect.left) / rect.width) * (WIDTH - PAD.left - PAD.right) + PAD.left;
    return Math.round(Math.min(last, Math.max(0, x.invert(local))));
  };
  const labelled = [...new Set([0, Math.floor(last / 2), last])];

  return (
    <ChartFrame id={id} question={question}>
      {series.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
          {series.map(({ name, tone }) => (
            <li key={name} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-2.5 ${SWATCH[tone]}`} />
              {name}
            </li>
          ))}
        </ul>
      )}
      <div ref={frame} className="relative">
        <svg
          ref={intro}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full outline-none focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
          role="group"
          tabIndex={0}
          aria-label={`${ariaLabel} Use the left and right arrow keys to read each ${bucket}.`}
          onFocus={(event) => point(index ?? last, event.currentTarget)}
          onBlur={() => point(null, document.body)}
          onKeyDown={(event) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
            if (!step) return;
            event.preventDefault();
            point(Math.min(last, Math.max(0, (index ?? last) + step)), event.currentTarget);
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
                {unit(tick)}
              </text>
            </g>
          ))}
          {series.map(({ name, tone }, which) => (
            <path
              key={name}
              d={path(which)}
              data-draw
              fill="none"
              strokeWidth={3}
              strokeLinecap="square"
              className={STROKE[tone]}
            />
          ))}
          {labelled.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}
              className="fill-muted-foreground font-display text-[10px] font-bold uppercase"
            >
              {axisLabel(points[i].day, bucket)}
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
              {series.map(({ name, tone }, which) => points[index].values[which] !== null && (
                <rect
                  key={name}
                  x={x(index) - 5}
                  y={y(points[index].values[which] ?? 0) - 5}
                  width={10}
                  height={10}
                  strokeWidth={2}
                  className={`${FILL[tone]} stroke-card`}
                />
              ))}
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
      {note && <p className="text-xs font-semibold">{note}</p>}
      <DataTable
        caption={caption}
        head={[bucket === "day" ? "Day" : bucket === "week" ? "Week starting" : "Month", ...series.map(({ name }) => name)]}
        rows={points.map(({ day, values }) => [day, ...values.map(unit)])}
      />
    </ChartFrame>
  );
}
