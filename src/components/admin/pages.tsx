import Link from "next/link";
import {
  AdminTable,
  Failed,
  RangeNav,
  adminLink,
  formatCount,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import { longDay } from "@/components/casebook/chart-model";
import { Tile } from "@/components/casebook/stat-tiles";
import {
  PAGES_ROWS_LIMIT,
  PAGES_SHOWS,
  PAGES_SORTS,
  type AdminRange,
  type PagesOrder,
  type PagesShow,
  type PagesSort,
} from "@/config/admin";
import {
  getAdminPagesPlay,
  getAdminPagesSearch,
  getAdminPagesTraffic,
} from "@/lib/data/admin-pages";
import {
  arrangePages,
  joinPages,
  seenNotClicked,
  type PageRow,
} from "@/utils/admin-pages";

export type PagesView = PagesOrder & { range: AdminRange };

const SORT_LABEL: Record<PagesSort, string> = {
  impressions: "Impressions",
  clicks: "Clicks",
  ctr: "Click-through rate",
  position: "Position",
  visitors: "Visitors",
  pageViews: "Page views",
  starts: "Starts",
  startRate: "Start rate",
  solves: "Solves",
  solveRate: "Solve rate",
};

const SHOW_LABEL: Record<PagesShow, string> = {
  all: "Everything",
  puzzles: "Puzzle pages",
  types: "Type pages",
  other: "Everything else",
};

const decimal = (value: number) => Math.round(value * 10) / 10;
const rate = (value: number | null) => (value === null ? "–" : `${decimal(value * 100)}%`);
const place = (value: number | null) => (value === null ? "–" : decimal(value).toFixed(1));
const count = (value: number | null) => (value === null ? "–" : formatCount(value));

function pagesHref({ range, sort, descending, show }: PagesView) {
  const params = new URLSearchParams({ range, sort, dir: descending ? "desc" : "asc", show });
  return `/admin/pages?${params}`;
}

const chip =
  "border-2 border-border px-2 py-0.5 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground";
const navClass = "flex flex-wrap items-center gap-2 text-sm font-semibold";
const navTitle = "font-display font-bold tracking-[0.04em] uppercase";

function SortNav({ view }: { view: PagesView }) {
  return (
    <nav aria-label="Sort pages by" className={navClass}>
      <span className={navTitle}>Sort pages by</span>
      {PAGES_SORTS.map((sort) => {
        const current = sort === view.sort;
        const descending = current ? !view.descending : sort !== "position";
        return (
          <Link
            key={sort}
            prefetch={false}
            scroll={false}
            href={pagesHref({ ...view, sort, descending })}
            aria-current={current ? "true" : undefined}
            className={chip}
          >
            {SORT_LABEL[sort]}
            {current ? (view.descending ? " (high to low)" : " (low to high)") : ""}
          </Link>
        );
      })}
    </nav>
  );
}

function ShowNav({ view }: { view: PagesView }) {
  return (
    <nav aria-label="Show" className={navClass}>
      <span className={navTitle}>Show</span>
      {PAGES_SHOWS.map((show) => (
        <Link
          key={show}
          prefetch={false}
          scroll={false}
          href={pagesHref({ ...view, show })}
          aria-current={show === view.show ? "true" : undefined}
          className={chip}
        >
          {SHOW_LABEL[show]}
        </Link>
      ))}
    </nav>
  );
}

type Reads = Awaited<ReturnType<typeof readSources>>;

async function readSources(range: AdminRange, now: Date, only?: string) {
  const [search, traffic, play] = await Promise.all([
    settle("Search figures", getAdminPagesSearch(range, now, undefined, only)),
    settle("Page views and visitors", getAdminPagesTraffic(range, now, undefined, only)),
    settle("Starts and solves", getAdminPagesPlay(range, now, undefined, only)),
  ]);
  return {
    search,
    traffic,
    play,
    rows: joinPages({
      search: search.failed ? null : search.value.figures,
      traffic: traffic.failed ? null : traffic.value,
      play: play.failed ? null : play.value,
    }),
  };
}

const ERROR = "Error";

/** The figures of a row, with a failed source's columns reading "Error". */
function cellsOf(row: PageRow, { search, traffic, play }: Reads) {
  const s = (text: string) => (search.failed ? ERROR : text);
  const t = (text: string) => (traffic.failed ? ERROR : text);
  const p = (text: string) => (play.failed ? ERROR : text);
  return [
    s(count(row.impressions)),
    s(count(row.clicks)),
    s(rate(row.ctr)),
    s(place(row.position)),
    t(count(row.visitors)),
    t(count(row.pageViews)),
    p(count(row.starts)),
    traffic.failed || play.failed ? ERROR : rate(row.startRate),
    p(count(row.solves)),
    p(rate(row.solveRate)),
  ];
}

const FIGURE_HEAD = PAGES_SORTS.map((sort) => SORT_LABEL[sort]);

function PageLink({ row }: { row: PageRow }) {
  return (
    <span className="block min-w-40 break-all">
      {row.kind === "puzzle" ? (
        <Link href={`/admin/puzzles/${row.typeKey}/${row.slug}`} prefetch={false} className={adminLink}>
          {row.path}
        </Link>
      ) : (
        row.path
      )}
    </span>
  );
}

function Caveats({ searchLast, searchFailed }: { searchLast: string | null; searchFailed: boolean }) {
  return (
    <div className="flex flex-col gap-2 text-sm font-semibold">
      <p>
        {searchFailed
          ? "Search figures could not be read."
          : searchLast
            ? `Search figures run up to ${longDay(searchLast)}: Google's final data is two or three days behind, so the last days of the range have none yet.`
            : "No search figures are stored for this range yet: Google's final data is two or three days behind."}
      </p>
      <p>
        The three sources count different days: Search Console&apos;s are Pacific Time, Web
        Analytics&apos; are UTC and play events&apos; are London. So this page shows totals for the
        range, never a single day. Visitors are counted per day and added up.
      </p>
      <p>
        Web Analytics keeps each day&apos;s top 100 paths and adds up the rest as one row, &ldquo;Others&rdquo;,
        so a quiet page can show search clicks and no views. Query-string variants are counted under their path,
        and every other host under &ldquo;Other hosts&rdquo;.
      </p>
      <p>
        A start is the first move or entry on a puzzle, not opening the page. A puzzle solved in the range may
        have been started before it, so a solve rate can pass 100%.
      </p>
    </div>
  );
}

export async function Pages({ view }: { view: PagesView }) {
  const now = new Date();
  const reads = await readSources(view.range, now);
  const { search, rows } = reads;
  const shown = arrangePages(rows, view);
  const unclicked = seenNotClicked(rows);

  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">Pages, {rangeLabel(view.range)}</h2>
      <RangeNav days={view.range} path="/admin/pages" />
      <Caveats
        searchLast={search.failed ? null : search.value.last}
        searchFailed={search.failed}
      />
      {[reads.search, reads.traffic, reads.play].map(
        (read) => read.failed && <Failed key={read.what} what={read.what} />,
      )}
      {!search.failed && (
        <AdminTable
          caption="Seen but not clicked"
          empty="No page is on the first page of results with a click-through below the median."
          head={["Page", "Impressions", "Clicks", "Click-through rate", "Position"]}
          rows={unclicked.rows.map((row) => ({
            key: row.path,
            cells: [
              <PageLink key="page" row={row} />,
              count(row.impressions),
              count(row.clicks),
              rate(row.ctr),
              place(row.position),
            ],
          }))}
        />
      )}
      {!search.failed && unclicked.median !== null && (
        <p className="-mt-6 text-xs font-semibold">
          First page of results is an average position of 10 or better. The median click-through
          rate of the pages with impressions in this range is {rate(unclicked.median)}.
        </p>
      )}
      <div className="flex flex-col gap-3">
        <SortNav view={view} />
        <ShowNav view={view} />
        <AdminTable
          caption="Pages"
          empty="No pages in this range."
          head={["Page", ...FIGURE_HEAD]}
          rows={shown.map((row) => ({
            key: row.path,
            cells: [<PageLink key="page" row={row} />, ...cellsOf(row, reads)],
          }))}
        />
        <p className="text-xs font-semibold">
          The first {PAGES_ROWS_LIMIT} rows by the chosen order. Rates are computed on read: click-through is clicks
          over impressions, the start rate is starts over page views (puzzle pages only) and the solve rate
          is solves over starts. The start rate leaves out the starts of days with no page views stored for the
          page, today among them. A dash is a figure the page has no source for.
        </p>
      </div>
    </div>
  );
}

/** The same figures for one page, from the same three sources. */
export async function PageFunnel({ path, range }: { path: string; range: AdminRange }) {
  const reads = await readSources(range, new Date(), path);
  const row = reads.rows.find((candidate) => candidate.path === path);
  const figure = (text: string, failed: boolean) => (failed ? ERROR : text);
  const [searchFailed, trafficFailed, playFailed] = [
    reads.search.failed,
    reads.traffic.failed,
    reads.play.failed,
  ];
  const tiles = [
    ["Search impressions", figure(count(row?.impressions ?? 0), searchFailed)],
    ["Search clicks", figure(count(row?.clicks ?? 0), searchFailed)],
    ["Average position", figure(place(row?.position ?? null), searchFailed)],
    ["Visitors", figure(count(row?.visitors ?? 0), trafficFailed)],
    ["Page views", figure(count(row?.pageViews ?? 0), trafficFailed)],
    ["Starts", figure(count(row?.starts ?? 0), playFailed)],
    ["Solves", figure(count(row?.solves ?? 0), playFailed)],
  ];
  return (
    <section className="flex flex-col gap-3" aria-label="Where players come from">
      <h3 className="font-display text-lg font-bold tracking-[0.04em] uppercase">
        From search to solve
      </h3>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <Tile key={label} label={label}>
            <dd className="font-display text-4xl font-bold">{value}</dd>
          </Tile>
        ))}
      </dl>
      <p className="text-xs font-semibold">
        Click-through {rate(row?.ctr ?? null)} · start rate {rate(row?.startRate ?? null)} · solve rate{" "}
        {rate(row?.solveRate ?? null)}. Range totals only: the sources&apos; days differ. The start rate uses only
        the starts of days with page views stored for this page.{" "}
        <Link href={`/admin/pages?range=${range}`} prefetch={false} className={adminLink}>
          All pages
        </Link>
      </p>
      {[reads.search, reads.traffic, reads.play].map(
        (read) => read.failed && <Failed key={read.what} what={read.what} />,
      )}
    </section>
  );
}
