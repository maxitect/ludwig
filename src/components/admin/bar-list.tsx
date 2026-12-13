import Link from "next/link";
import { ChartFrame, DataTable } from "@/components/casebook/chart-parts";

type Tone = "outline" | "foreground" | "primary";

const FILL: Record<Tone, string> = {
  outline: "border-2 border-foreground",
  foreground: "bg-foreground",
  primary: "bg-primary",
};

export type BarRow = {
  label: string;
  detail: string;
  link?: string;
  bars: { name: string; value: number; tone: Tone }[];
};

/**
 * Horizontal bars in plain markup. A row's bars stack in one line (`stacked`) or each take a line of their own.
 * Every bar is scaled against the largest line in the list.
 */
export function BarList({
  id,
  question,
  rows,
  stacked = false,
  note,
  table,
}: {
  id: string;
  question: string;
  rows: BarRow[];
  stacked?: boolean;
  note?: string;
  table: { caption: string; head: string[]; rows: (string | number)[][] };
}) {
  const line = (row: BarRow) =>
    stacked
      ? row.bars.reduce((sum, { value }) => sum + value, 0)
      : Math.max(0, ...row.bars.map(({ value }) => value));
  const scale = Math.max(1, ...rows.map(line));
  const percent = (value: number) => `${(value / scale) * 100}%`;
  const legend = rows[0]?.bars ?? [];

  return (
    <ChartFrame id={id} question={question}>
      {rows.length === 0 ? (
        <p className="text-sm font-semibold">Nothing in this range.</p>
      ) : (
        <>
          {legend.length > 1 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
              {legend.map(({ name, tone }) => (
                <li key={name} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={`size-2.5 ${FILL[tone]}`} />
                  {name}
                </li>
              ))}
            </ul>
          )}
          <ul className="flex flex-col gap-3">
            {rows.map((row) => (
              <li key={row.label} className="flex flex-col gap-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-display text-sm font-bold tracking-[0.04em] uppercase">
                  <span className="min-w-0 break-words">
                    {row.link ? (
                      <Link
                        href={row.link}
                        prefetch={false}
                        className="underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {row.label}
                      </Link>
                    ) : (
                      row.label
                    )}
                  </span>
                  <span className="font-light whitespace-nowrap">{row.detail}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`flex border-2 border-grid-blue ink:border-muted ${stacked ? "h-4.5 flex-row" : "flex-col gap-0.5 p-0.5"}`}
                >
                  {row.bars.map(({ name, value, tone }) => (
                    <span
                      key={name}
                      className={`${FILL[tone]} ${stacked ? "h-full" : "h-2.5"}`}
                      style={{ width: percent(value) }}
                    />
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {note && <p className="text-xs font-semibold">{note}</p>}
      <DataTable {...table} />
    </ChartFrame>
  );
}
