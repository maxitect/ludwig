import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Walker } from "@/components/brand";
import { CHARTS_MIN_SOLVES, PAGE_PX, RECENT_ROWS_PER_PAGE, TYPES_PER_PAGE } from "@/config/casebook";
import type { getCasebook } from "@/lib/data/casebook";
import { cn } from "@/utils/cn";
import { formatDuration } from "@/utils/format-duration";
import { BookCharts } from "./book-charts";
import type { BookChartKey } from "./book-charts-view";
import { plural } from "./chart-model";

type Casebook = Awaited<ReturnType<typeof getCasebook>>;

export type BookPage = { key: string; title: string; node: ReactNode };

/**
 * A page is paper in both themes: the semantic tokens the shared charts read are pinned to Paper's inside it. Where the
 * scene shows (`book:`), a page is the fixed printed area of the 3D page; elsewhere it flows as the 2D Casebook's sheet.
 */
const PAPER = {
  "--foreground": "var(--color-ink)",
  "--muted-foreground": "var(--color-ink-soft)",
  "--card": "transparent",
  "--border": "var(--color-ink)",
  "--muted": "var(--color-paper-shade)",
  "--page-w": `${PAGE_PX.width}px`,
  "--page-h": `${PAGE_PX.height}px`,
} as CSSProperties;

const linkClass =
  "font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

function Page({ id, folio, running, children }: { id: string; folio: number; running: string; children: ReactNode }) {
  const verso = folio % 2 === 0;
  return (
    <article
      id={id}
      data-book-page={id}
      aria-labelledby={`${id}-title`}
      style={PAPER}
      className="paper-sheet relative flex flex-col p-5 font-sans [text-size-adjust:none] book:h-(--page-h) book:w-(--page-w) book:overflow-hidden book:border-0 book:bg-transparent book:px-7 book:pt-6 book:pb-9 book:shadow-none"
    >
      <header
        aria-hidden="true"
        className={cn(
          "hidden border-b border-current pb-1 font-display text-[10px] font-bold tracking-[0.18em] uppercase book:flex",
          verso ? "justify-start" : "justify-end",
        )}
      >
        {running}
      </header>
      <div className="flex flex-1 flex-col book:pt-5">{children}</div>
      {folio > 0 && (
        <footer
          aria-hidden="true"
          className={cn("absolute bottom-3 hidden font-display text-[11px] font-bold book:block", verso ? "left-7" : "right-7")}
        >
          {folio}
        </footer>
      )}
    </article>
  );
}

function Heading({ id, top, bottom }: { id: string; top: string; bottom: string }) {
  return (
    <h2 id={`${id}-title`} className="flex flex-col font-display uppercase">
      <span className="text-[13px] font-light tracking-[0.12em]">{top}</span>
      <span className="text-[30px] leading-none font-bold tracking-[0.04em]">{bottom}</span>
    </h2>
  );
}

/** A ruled ledger line: the label on the left, its figure set right. */
function Entry({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-current py-1.5">
      <dt className="font-display text-[12px] font-bold tracking-[0.1em] uppercase">{label}</dt>
      <dd className="text-right font-display text-[22px] leading-none font-bold">{children}</dd>
    </div>
  );
}

/**
 * T234's charts on a page, with their frame taken off: the page is the frame. Axis labels are set at 15 px on the page.
 * The page is paper in Ink too, so the rules the charts draw in `muted` on Ink's dark ground keep Paper's grid blue.
 */
const chartClass =
  "mt-4 [&_section]:gap-2 [&_section]:border-0 [&_section]:p-0 [&_h3]:text-[12px] [&_.text-sm]:text-[15px] [&_ul.grid]:grid-cols-2! [&_ul.grid]:gap-2 [&_ul.grid_li]:p-2 [&_ul.grid_li_svg]:h-6 ink:[&_[class~='ink:stroke-muted']]:stroke-grid-blue ink:[&_[class~='ink:border-muted']]:border-grid-blue ink:[&_[class~='ink:fill-muted']]:fill-grid-blue";

const solvedOn = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function chartPage(chart: BookChartKey, casebook: Casebook, page = 0) {
  return (
    <div className={chartClass}>
      <BookCharts chart={chart} charts={casebook.charts} currentStreak={casebook.stats.currentStreak} page={page} />
    </div>
  );
}

/**
 * The Casebook's sections as the pages of a book, in reading order: the title page with the contents, streaks and
 * totals, a page per chart (the activity heatmap on its own), by category, and the solved list over as many pages as
 * it needs. A player with no solves has the title page with T234's empty state. Always an even count, so the last
 * spread is whole.
 */
export function casebookPages(casebook: Casebook, owner: string): BookPage[] {
  const empty = casebook.recent.length === 0;
  const fewSolves = casebook.stats.total < CHARTS_MIN_SOLVES;
  const recentPages = Array.from({ length: Math.ceil(casebook.recent.length / RECENT_ROWS_PER_PAGE) }, (_, i) =>
    casebook.recent.slice(i * RECENT_ROWS_PER_PAGE, (i + 1) * RECENT_ROWS_PER_PAGE),
  );
  const { stats, charts } = casebook;
  const typePages = Math.max(1, Math.ceil(charts.types.length / TYPES_PER_PAGE));
  const favourite = charts.categories.reduce<(typeof charts.categories)[number] | null>(
    (best, row) => (row.solved > (best?.solved ?? 0) ? row : best),
    null,
  );

  type Body = { key: string; title: string; running: string; body: (id: string) => ReactNode };
  const bodies: Body[] = empty
    ? []
    : [
        {
          key: "tiles",
          title: "Streaks and totals",
          running: "Streaks and totals",
          body: (id) => (
            <>
              <Heading id={id} top="Your progress" bottom="Streaks and totals" />
              <dl className="flex flex-col">
                <div className="mt-5 flex items-end gap-3 border-y-2 border-current py-3">
                  <dt className="flex flex-col pb-1 font-display uppercase">
                    <span className="text-[11px] font-light tracking-[0.14em]">Current streak</span>
                    <span className="text-[18px] font-bold">{stats.currentStreak === 1 ? "day" : "days"} running</span>
                  </dt>
                  <dd className="order-first font-display text-[84px] leading-[0.8] font-bold text-ludwig-red">{stats.currentStreak}</dd>
                </div>
                <Entry label="Longest streak">{stats.longestStreak}</Entry>
                <Entry label="Solved">{stats.total}</Entry>
                <Entry label="This week">{stats.thisWeek}</Entry>
                <Entry label="Favourite category">
                  <span className="block text-[18px] uppercase">{favourite ? favourite.name : "None yet"}</span>
                  {favourite && <span className="block text-[11px] font-light uppercase">{plural(favourite.solved, "solve")}</span>}
                </Entry>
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
            </>
          ),
        },
        ...(fewSolves
          ? [
              {
                key: "charts",
                title: "The charts",
                running: "The charts",
                body: (id: string) => (
                  <>
                    <Heading id={id} top="Over time" bottom="The charts" />
                    <div className="mt-5 flex flex-col items-start gap-3">
                      <Walker />
                      <p>Solve a few more and the charts fill in.</p>
                    </div>
                  </>
                ),
              },
            ]
          : (
              [
                ["charts", "Solves over time", "Week by week", "Solves", "weekly"],
                ["activity", "Activity", "Day by day", "Activity", "activity"],
                ["strongest", "Where you are strongest", "By kind", "Strongest", "kinds"],
                ["types", "Each type", "By type", "Each type", "types"],
                ["speed", "Speed", "By difficulty", "Speed", "speed"],
              ] as const
            ).flatMap(([key, title, top, bottom, chart]) =>
              Array.from({ length: chart === "types" ? typePages : 1 }, (_, i) => ({
                key: i === 0 ? key : `${key}-${i + 1}`,
                title: i === 0 ? title : `${title}, continued (${i + 1})`,
                running: title,
                body: (id: string) => (
                  <>
                    <Heading id={id} top={i === 0 ? top : "Continued"} bottom={bottom} />
                    {chartPage(chart, casebook, i)}
                  </>
                ),
              })),
            )),
        {
          key: "categories",
          title: "By category",
          running: "By category",
          body: (id) => (
            <>
              <Heading id={id} top="Your best" bottom="By category" />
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
                  {casebook.categories.map((row) => (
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
            </>
          ),
        },
        ...recentPages.map((rows, i) => ({
          key: i === 0 ? "recent" : `recent-${i + 1}`,
          title: i === 0 ? "Recent solves" : `Recent solves, continued (${i + 1})`,
          running: "Recent solves",
          body: (id: string) => (
            <>
              <Heading id={id} top={i === 0 ? "Cases closed" : "Continued"} bottom="Recent solves" />
              <ul className="mt-5 flex flex-col">
                {rows.map((solve) => (
                  <li key={solve.attemptId} className="border-b border-current">
                    <Link
                      href={`/puzzles/${solve.typeKey}/${solve.puzzleSlug}`}
                      prefetch={false}
                      className="flex items-baseline justify-between gap-3 py-1.5 hover:underline focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-display text-[14px] font-bold tracking-[0.04em] uppercase">{solve.puzzleTitle}</span>
                        <span className="truncate text-[11px]">
                          {solve.typeName} · {solvedOn.format(solve.completedAt)}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12px] whitespace-nowrap">
                        {formatDuration(solve.durationMs)} · {plural(solve.hints, "hint")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ),
        })),
      ];

  const title: Body = {
    key: "contents",
    title: "Contents",
    running: "Ludwig.",
    body: (id) => (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <p className="font-display text-[12px] font-light tracking-[0.3em] uppercase">The casebook of</p>
        <p className="font-display text-[28px] leading-tight font-bold tracking-[0.06em] uppercase">{owner}</p>
        <div aria-hidden="true" className="h-0.5 w-16 bg-ludwig-red" />
        {empty ? (
          <div className="flex flex-col items-center gap-3">
            <h2 id={`${id}-title`} className="sr-only">
              Contents
            </h2>
            <Walker />
            <p>No cases closed yet. Solve a puzzle and it will be filed here.</p>
            <Link href="/puzzles" className={linkClass}>
              Open the Collection
            </Link>
          </div>
        ) : (
          <nav aria-labelledby={`${id}-title`} className="w-full max-w-60 text-left">
            <h2 id={`${id}-title`} className="mb-2 text-center font-display text-[11px] font-bold tracking-[0.2em] uppercase">
              Contents
            </h2>
            <ol className="flex flex-col gap-1 text-[13px]">
              {bodies
                .filter(({ key }) => !/^(recent|types)-\d/.test(key))
                .map(({ key, title: label }) => (
                  <li key={key} className="flex justify-between gap-2 border-b border-dotted border-current">
                    <a href={`#${key}`} className="underline-offset-2 hover:underline focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
                      {label}
                    </a>
                    <span className="font-display font-bold">{bodies.findIndex((body) => body.key === key) + 1}</span>
                  </li>
                ))}
            </ol>
          </nav>
        )}
      </div>
    ),
  };

  const all = [title, ...bodies];
  if (all.length % 2 === 1)
    all.push({ key: "endpaper", title: "End of the casebook", running: "", body: (id) => <h2 id={`${id}-title`} className="sr-only">End of the casebook</h2> });
  return all.map(({ key, title: label, running, body }, folio) => ({
    key,
    title: label,
    node: (
      <Page id={key} folio={folio} running={running}>
        {body(key)}
      </Page>
    ),
  }));
}
