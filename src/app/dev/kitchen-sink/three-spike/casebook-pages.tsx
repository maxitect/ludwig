"use client";

import type { CSSProperties, ReactNode } from "react";
import { WeeklyLine } from "@/components/casebook/weekly-line";
import { plural } from "@/components/casebook/chart-model";
import { formatDuration } from "@/utils/format-duration";
import { CASEBOOK_FIXTURE, CASEBOOK_OWNER } from "./casebook-fixture";

/** A page's printed area in CSS px: fixed, so a page's layout (and a long list's pagination) never depends on the screen. */
export const PAGE_PX = { width: 380, height: 585 } as const;

/** A book's pages are paper in both themes: the semantic tokens the shared charts read are pinned to Paper's inside one. */
const PAPER: CSSProperties = {
  width: PAGE_PX.width,
  height: PAGE_PX.height,
  ["--foreground" as string]: "var(--color-ink)",
  ["--muted-foreground" as string]: "var(--color-ink-soft)",
  ["--card" as string]: "transparent",
  ["--border" as string]: "var(--color-ink)",
  ["--muted" as string]: "var(--color-paper-shade)",
  color: "var(--color-ink)",
  textSizeAdjust: "none",
  WebkitTextSizeAdjust: "none",
};

export type PageKey = "title" | "tiles" | "weekly" | "categories";

function Page({ id, folio, running, children }: { id: PageKey; folio: number; running: string; children: ReactNode }) {
  const verso = folio % 2 === 0;
  return (
    <article
      id={`casebook-${id}`}
      data-book-page={id}
      aria-label={running}
      style={PAPER}
      className="relative flex flex-col px-7 pt-6 pb-9 font-sans"
    >
      <header className={`flex border-b border-current pb-1 font-display text-[10px] font-bold tracking-[0.18em] uppercase ${verso ? "justify-start" : "justify-end"}`}>
        {running}
      </header>
      <div className="flex flex-1 flex-col pt-5">{children}</div>
      <footer className={`absolute bottom-3 font-display text-[11px] font-bold ${verso ? "left-7" : "right-7"}`}>{folio}</footer>
    </article>
  );
}

function Heading({ top, bottom }: { top: string; bottom: string }) {
  return (
    <h2 className="flex flex-col font-display uppercase">
      <span className="text-[13px] font-light tracking-[0.12em]">{top}</span>
      <span className="text-[30px] leading-none font-bold tracking-[0.04em]">{bottom}</span>
    </h2>
  );
}

/** A ruled ledger line: the label on the left, its figure set right. */
function Entry({ label, value, red = false }: { label: string; value: ReactNode; red?: boolean }) {
  return (
    <div className="flex items-baseline justify-between border-b border-current py-1.5">
      <dt className="font-display text-[12px] font-bold tracking-[0.1em] uppercase">{label}</dt>
      <dd className={`font-display text-[22px] leading-none font-bold ${red ? "text-ludwig-red" : ""}`}>{value}</dd>
    </div>
  );
}

export function TitlePage() {
  return (
    <Page id="title" folio={0} running="Ludwig.">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <p className="font-display text-[12px] font-light tracking-[0.3em] uppercase">The casebook of</p>
        <p className="font-display text-[28px] leading-tight font-bold tracking-[0.06em] uppercase">{CASEBOOK_OWNER}</p>
        <div className="h-0.5 w-16 bg-ludwig-red" />
        <nav aria-label="Contents" className="w-full max-w-60 text-left">
          <p className="mb-2 text-center font-display text-[11px] font-bold tracking-[0.2em] uppercase">Contents</p>
          <ol className="flex flex-col gap-1 text-[13px]">
            {(
              [
                ["tiles", "Streaks and totals", 1],
                ["weekly", "Solves over time", 2],
                ["categories", "By category", 3],
              ] as const
            ).map(([key, label, folio]) => (
              <li key={key} className="flex justify-between gap-2 border-b border-dotted border-current">
                <a href={`#${key}`} className="underline-offset-2 hover:underline">
                  {label}
                </a>
                <span className="font-display font-bold">{folio}</span>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </Page>
  );
}

/** T234's tiles as a printed page: the streak large, then the totals as ruled ledger lines. */
export function TilesPage() {
  const { stats, charts } = CASEBOOK_FIXTURE;
  const favourite = charts.categories.reduce((best, row) => (row.solved > best.solved ? row : best));
  return (
    <Page id="tiles" folio={1} running="Streaks and totals">
      <Heading top="Your progress" bottom="Casebook" />
      <div className="mt-5 flex items-end gap-3 border-y-2 border-current py-3">
        <span className="font-display text-[84px] leading-[0.8] font-bold text-ludwig-red">{stats.currentStreak}</span>
        <span className="flex flex-col pb-1 font-display uppercase">
          <span className="text-[11px] font-light tracking-[0.14em]">Current streak</span>
          <span className="text-[18px] font-bold">{stats.currentStreak === 1 ? "day" : "days"} running</span>
        </span>
      </div>
      <dl className="mt-3 flex flex-col">
        <Entry label="Longest streak" value={stats.longestStreak} />
        <Entry label="Solved" value={stats.total} />
        <Entry label="This week" value={stats.thisWeek} />
        <div className="flex items-baseline justify-between border-b border-current py-1.5">
          <dt className="font-display text-[12px] font-bold tracking-[0.1em] uppercase">Favourite category</dt>
          <dd className="text-right font-display leading-tight uppercase">
            <span className="block text-[18px] font-bold">{favourite.name}</span>
            <span className="block text-[11px] font-light">{plural(favourite.solved, "solve")}</span>
          </dd>
        </div>
      </dl>
      {charts.fastest && (
        <div className="mt-auto border-2 border-current p-3">
          <p className="font-display text-[11px] font-light tracking-[0.14em] uppercase">Fastest solve</p>
          <p className="flex items-baseline justify-between gap-2">
            <span className="font-display text-[16px] leading-tight font-bold uppercase">
              {charts.fastest.title}
              <span className="block text-[11px] font-light">{charts.fastest.typeName}</span>
            </span>
            <span className="font-display text-[24px] font-bold">{formatDuration(charts.fastest.durationMs)}</span>
          </p>
        </div>
      )}
    </Page>
  );
}

/** The real D3 chart from the Casebook (T234), on the page with its frame taken off. */
export function WeeklyPage() {
  return (
    <Page id="weekly" folio={2} running="Solves over time">
      <Heading top="Week by week" bottom="Solves" />
      <p className="mt-3 text-[13px] leading-snug">
        Every solve since the book was opened, totalled at the end of each week. A red square marks a week with both
        weekly puzzles solved.
      </p>
      <div className="mt-4 [&_section]:gap-2 [&_section]:border-0 [&_section]:p-0 [&_h3]:text-[12px] [&_svg_text]:text-[15px]">
        <WeeklyLine charts={CASEBOOK_FIXTURE.charts} />
      </div>
    </Page>
  );
}

export function CategoriesPage() {
  return (
    <Page id="categories" folio={3} running="By category">
      <Heading top="Your best" bottom="By category" />
      <table className="mt-5 w-full border-collapse text-left text-[13px]">
        <thead>
          <tr className="border-y-2 border-current font-display text-[11px] tracking-[0.1em] uppercase">
            <th scope="col" className="py-1.5">
              Category
            </th>
            <th scope="col" className="py-1.5 text-right">
              Best
            </th>
            <th scope="col" className="py-1.5 text-right">
              Avg hints
            </th>
          </tr>
        </thead>
        <tbody>
          {CASEBOOK_FIXTURE.categories.map((row) => (
            <tr key={row.key} className="border-b border-current">
              <th scope="row" className="py-2 font-display text-[15px] font-bold uppercase">
                {row.name}
              </th>
              <td className="py-2 text-right font-display text-[15px] font-bold">{formatDuration(row.bestDurationMs)}</td>
              <td className="py-2 text-right">{row.avgHints}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}

export const PAGES: { key: PageKey; Component: () => ReactNode }[] = [
  { key: "title", Component: TitlePage },
  { key: "tiles", Component: TilesPage },
  { key: "weekly", Component: WeeklyPage },
  { key: "categories", Component: CategoriesPage },
];
