import Link from "next/link";
import type { ReactNode } from "react";
import { Walker } from "@/components/brand";
import { CHARTS_MIN_SOLVES } from "@/config/casebook";
import type { getCasebook } from "@/lib/data/casebook";
import { formatDuration } from "@/utils/format-duration";
import { plural } from "./chart-model";
import { CasebookCharts } from "./casebook-charts";
import { StatTiles } from "./stat-tiles";

type Casebook = Awaited<ReturnType<typeof getCasebook>>;

const solvedOn = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const focusRing =
  "focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section data-section={id} aria-labelledby={`flat-${id}-title`} className="flex flex-col gap-4">
      <h2
        id={`flat-${id}-title`}
        className="border-b-2 border-border pb-1 font-display text-2xl font-bold tracking-[0.04em] uppercase"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * The Casebook as a page: tiles, charts, By category and Recent solves. It is what shows wherever the book does not
 * (the plain setting, reduced motion, no WebGL 2, a failed scene, no script); the book's own pages are `casebookPages`.
 */
export function FlatCasebook({ casebook }: { casebook: Casebook }) {
  const { stats, charts, categories, recent } = casebook;

  if (recent.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Walker />
        <p>No cases closed yet. Solve a puzzle and it will be filed here.</p>
        <Link href="/puzzles" className={`font-bold underline underline-offset-4 ${focusRing}`}>
          Open the Collection
        </Link>
      </div>
    );
  }

  return (
    <div data-flat-casebook className="flex flex-col gap-10">
      <Section id="tiles" title="Streaks and totals">
        <StatTiles stats={stats} fastest={charts.fastest} />
      </Section>

      <Section id="charts" title="Over time">
        {stats.total < CHARTS_MIN_SOLVES ? (
          <div className="flex flex-col items-start gap-3">
            <Walker />
            <p>Solve a few more and the charts fill in.</p>
          </div>
        ) : (
          <CasebookCharts charts={charts} currentStreak={stats.currentStreak} />
        )}
      </Section>

      <Section id="categories" title="By category">
        <div className="overflow-x-auto bg-background">
          <table className="w-full border-2 border-border text-left">
            <thead className="bg-muted">
              <tr className="border-b-2 border-border">
                <th scope="col" className="p-3">
                  Category
                </th>
                <th scope="col" className="w-28 p-3 text-right">
                  Best
                </th>
                <th scope="col" className="w-28 p-3 text-right">
                  Avg hints
                </th>
              </tr>
            </thead>
            <tbody>
              {categories.map((row) => (
                <tr key={row.key} className="border-b border-border">
                  <th scope="row" className="p-3 font-bold">
                    {row.name}
                  </th>
                  <td className="p-3 text-right tabular-nums">{formatDuration(row.bestDurationMs)}</td>
                  <td className="p-3 text-right tabular-nums">{row.avgHints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="recent" title="Recent solves">
        <ul className="grid gap-2 lg:grid-cols-2 lg:gap-4 lg:[&>li:last-child:nth-child(odd)]:col-span-2">
          {recent.map((solve) => (
            <li key={solve.attemptId} className="flex">
              <Link
                href={`/puzzles/${solve.typeKey}/${solve.puzzleSlug}`}
                prefetch={false}
                className={`flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-2 border-border bg-background p-3 hover:bg-muted ${focusRing}`}
              >
                <span className="flex flex-col">
                  <span className="font-display text-lg font-bold tracking-[0.04em] uppercase">{solve.puzzleTitle}</span>
                  <span className="text-sm text-muted-foreground">
                    {solve.typeName} · {solvedOn.format(solve.completedAt)}
                  </span>
                </span>
                <span className="text-sm">
                  {formatDuration(solve.durationMs)} · {plural(solve.hints, "hint")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
