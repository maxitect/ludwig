import Link from "next/link";
import {
  AdminTable,
  Notice,
  RangeNav,
  Read,
  adminLink,
  formatCount,
  formatStamp,
  percent,
  rangeLabel,
  settle,
} from "@/components/admin/admin-parts";
import { BarList } from "@/components/admin/bar-list";
import { TimeChart } from "@/components/admin/time-chart";
import { longDay } from "@/components/casebook/chart-model";
import { Tile } from "@/components/casebook/stat-tiles";
import {
  SEARCH_ROWS_LIMIT,
  SEARCH_SORTS,
  searchSortDescends,
  type AdminRange,
  type SearchOrder,
  type SearchSort,
} from "@/config/admin";
import { SEARCH_DIMENSIONS, type SearchDimension } from "@/config/search-console";
import {
  getAdminIndexCoverage,
  getAdminSearchDimensions,
  getAdminSearchPages,
  getAdminSearchQueries,
  getAdminSearchSeries,
  getAdminSitemapStatus,
} from "@/lib/data/admin-search";
import { completeBuckets, partialNote } from "@/utils/admin-buckets";

export type SearchView = { range: AdminRange; queries: SearchOrder; pages: SearchOrder };

const SORT_LABEL: Record<SearchSort, string> = {
  clicks: "Clicks",
  impressions: "Impressions",
  ctr: "Click-through rate",
  position: "Position",
};

const DIMENSION_TITLES: Record<SearchDimension, { question: string; label: string }> = {
  country: { question: "Which countries?", label: "Country" },
  device: { question: "Which devices?", label: "Device" },
};

/** Google's codes: three-letter countries, with `zzz` for unknown, and upper-case device names. */
const dimensionLabel = (dimension: SearchDimension, value: string) =>
  dimension === "device"
    ? value.toLowerCase()
    : value === "zzz"
      ? "Unknown"
      : value.toUpperCase();

const decimal = (value: number) => Math.round(value * 10) / 10;
const rate = (value: number | null) => (value === null ? "–" : `${decimal(value * 100)}%`);
const place = (value: number | null) => (value === null ? "–" : decimal(value).toFixed(1));

function viewHref({ range, queries, pages }: SearchView) {
  const direction = ({ descending }: SearchOrder) => (descending ? "desc" : "asc");
  const params = new URLSearchParams({
    range,
    qsort: queries.sort,
    qdir: direction(queries),
    psort: pages.sort,
    pdir: direction(pages),
  });
  return `/admin/search?${params}`;
}

function SortNav({
  view,
  table,
  label,
}: {
  view: SearchView;
  table: "queries" | "pages";
  label: string;
}) {
  const order = view[table];
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-2 text-sm font-semibold">
      <span className="font-display font-bold tracking-[0.04em] uppercase">{label}</span>
      {SEARCH_SORTS.map((sort) => {
        const current = sort === order.sort;
        const descending = current ? !order.descending : searchSortDescends(sort);
        return (
          <Link
            key={sort}
            prefetch={false}
            scroll={false}
            href={viewHref({ ...view, [table]: { sort, descending } })}
            aria-current={current ? "true" : undefined}
            className="border-2 border-border px-2 py-0.5 hover:bg-muted focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground"
          >
            {SORT_LABEL[sort]}
            {current ? (order.descending ? " (high to low)" : " (low to high)") : ""}
          </Link>
        );
      })}
    </nav>
  );
}

const FIGURE_HEAD = ["Clicks", "Impressions", "Click-through rate", "Position"];

const figureCells = (row: {
  clicks: number;
  impressions: number;
  ctr: number | null;
  position: number | null;
}) => [formatCount(row.clicks), formatCount(row.impressions), rate(row.ctr), place(row.position)];

function Total({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Tile label={label}>
      <dd className="font-display text-4xl font-bold">{value}</dd>
      {note && <dd className="text-xs font-semibold">{note}</dd>}
    </Tile>
  );
}

type Series = Awaited<ReturnType<typeof getAdminSearchSeries>>;

function Performance({ bucket, end, points, totals }: Series) {
  if (totals.days === 0) {
    return (
      <Notice title="No search figures stored">
        The history holds no day in this range. It is filled each morning from Google Search
        Console, two or three days behind.
      </Notice>
    );
  }
  const drawn = completeBuckets(points, end, bucket);
  const partial = partialNote(points, end, bucket);
  const chart = (
    id: string,
    question: string,
    name: string,
    value: (point: Series["points"][number]) => number | null,
    extra: { suffix?: string; note?: string } = {},
  ) => (
    <TimeChart
      id={id}
      question={question}
      ariaLabel={`${name} per ${bucket}.`}
      bucket={bucket}
      series={[{ name, tone: "foreground" }]}
      points={drawn.map((point) => ({ day: point.day, values: [value(point)] }))}
      caption={`${name} per ${bucket}, Pacific Time`}
      suffix={extra.suffix}
      note={`${extra.note ?? ""}${partial}`.trim() || undefined}
    />
  );
  return (
    <>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Total label="Clicks" value={formatCount(totals.clicks)} />
        <Total label="Impressions" value={formatCount(totals.impressions)} />
        <Total label="Click-through rate" value={rate(totals.ctr)} />
        <Total label="Average position" value={place(totals.position)} note="1 is the top result." />
      </dl>
      <p className="text-xs font-semibold">
        {totals.days} {totals.days === 1 ? "day" : "days"} stored, {longDay(totals.first!)} to{" "}
        {longDay(totals.last!)}.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {chart("chart-admin-search-clicks", "How many clicks?", "Clicks", ({ clicks }) => clicks)}
        {chart(
          "chart-admin-search-impressions",
          "How often does the site appear?",
          "Impressions",
          ({ impressions }) => impressions,
        )}
        {chart(
          "chart-admin-search-ctr",
          "How often is it clicked?",
          "Click-through rate",
          ({ ctr }) => (ctr === null ? null : decimal(ctr * 100)),
          { suffix: "%" },
        )}
        {chart(
          "chart-admin-search-position",
          "Where does it appear?",
          "Average position",
          ({ position }) => (position === null ? null : decimal(position)),
          { note: "Lower is better: 1 is the top result." },
        )}
      </div>
    </>
  );
}

type Sitemap = NonNullable<Awaited<ReturnType<typeof getAdminSitemapStatus>>>;

function SitemapStatus({ sitemap }: { sitemap: Sitemap }) {
  return (
    <AdminTable
      caption="Sitemap"
      head={["Read", "Last downloaded", "Last submitted", "Pending", "Errors", "Warnings", "Submitted"]}
      rows={[
        {
          key: sitemap.day,
          cells: [
            longDay(sitemap.day),
            formatStamp(sitemap.lastDownloaded),
            formatStamp(sitemap.lastSubmitted),
            sitemap.isPending ? "Yes" : "No",
            sitemap.errors,
            sitemap.warnings,
            sitemap.contents
              .map(({ type, submitted }) => `${formatCount(submitted)} ${type}`)
              .join(" · ") || "–",
          ],
        },
      ]}
    />
  );
}

type Coverage = Awaited<ReturnType<typeof getAdminIndexCoverage>>;

function IndexCoverage({ total, checked, indexed, groups }: Coverage) {
  if (total === 0) {
    return (
      <Notice title="No index coverage yet">
        Each morning the import asks Google about the sitemap&apos;s pages, the longest unchecked
        first.
      </Notice>
    );
  }
  return (
    <>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Total label="Indexed" value={formatCount(indexed)} />
        <Total label="Not indexed" value={formatCount(checked - indexed)} />
        <Total
          label="Sitemap checked"
          value={percent(checked, total)}
          note={`${formatCount(checked)} of ${formatCount(total)} pages`}
        />
      </dl>
      <ul className="flex flex-col gap-2">
        {groups.map((group) => (
          <li key={`${group.indexed}-${group.coverageState}`} className="border-2 border-border bg-card">
            <details>
              <summary className="cursor-pointer px-4 py-2 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring">
                <span className="font-display font-bold tracking-[0.04em] uppercase">
                  {group.coverageState}
                </span>{" "}
                · {group.indexed ? "indexed" : "not indexed"} · {formatCount(group.pages)}{" "}
                {group.pages === 1 ? "page" : "pages"} · oldest check{" "}
                {formatStamp(group.oldestCheck)}
              </summary>
              <ul className="flex flex-col gap-1 border-t-2 border-border px-4 py-2 text-sm break-all">
                {group.paths.map((path) => (
                  <li key={path}>{path}</li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}

export async function Search({ view }: { view: SearchView }) {
  const now = new Date();
  const { range } = view;
  const [series, queries, pages, dimensions, sitemap, coverage] = await Promise.all([
    settle("Clicks and impressions", getAdminSearchSeries(range, now)),
    settle("Top queries", getAdminSearchQueries(range, now, undefined, view.queries)),
    settle("Top pages", getAdminSearchPages(range, now, undefined, view.pages)),
    settle("Countries and devices", getAdminSearchDimensions(range, now)),
    settle("Sitemap status", getAdminSitemapStatus()),
    settle("Index coverage", getAdminIndexCoverage()),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h2 className="sr-only">Search, {rangeLabel(range)}</h2>
      <RangeNav days={range} path="/admin/search" />
      <p className="text-sm font-semibold">
        Google web search, as Search Console reports it. Days are Google&apos;s, in Pacific Time,
        so they do not line up with the London days on the other pages.
      </p>
      <Read read={series}>{(value) => <Performance {...value} />}</Read>
      <p className="text-xs font-semibold">
        Google leaves anonymised queries out of the query rows, so they add up to less than the
        totals above. A search that shows two of the site&apos;s pages counts once above and once for each
        page, so the page rows can add up to more. Each table shows the top {SEARCH_ROWS_LIMIT} by the chosen order.
      </p>
      <div className="flex flex-col gap-3">
        <SortNav view={view} table="queries" label="Sort queries by" />
        <Read read={queries}>
          {(rows) => (
            <AdminTable
              caption="Top queries"
              empty="No queries in this range."
              head={["Query", ...FIGURE_HEAD]}
              rows={rows.map((row) => ({
                key: row.query,
                cells: [
                  <span key="query" className="block min-w-40 break-words">{row.query}</span>,
                  ...figureCells(row),
                ],
              }))}
            />
          )}
        </Read>
      </div>
      <div className="flex flex-col gap-3">
        <SortNav view={view} table="pages" label="Sort pages by" />
        <Read read={pages}>
          {(rows) => (
            <AdminTable
              caption="Top pages"
              empty="No pages in this range."
              head={["Page", ...FIGURE_HEAD]}
              rows={rows.map((row) => ({
                key: row.path,
                cells: [
                  <span key="page" className="block min-w-40 break-all">
                    {row.typeKey ? (
                      <Link
                        href={`/admin/puzzles/${row.typeKey}/${row.slug}`}
                        prefetch={false}
                        className={adminLink}
                      >
                        {row.path}
                      </Link>
                    ) : (
                      row.path
                    )}
                  </span>,
                  ...figureCells(row),
                ],
              }))}
            />
          )}
        </Read>
      </div>
      <Read read={dimensions}>
        {(byDimension) => (
          <div className="grid gap-4 lg:grid-cols-2">
            {SEARCH_DIMENSIONS.map((dimension) => {
              const { question, label } = DIMENSION_TITLES[dimension];
              const rows = byDimension[dimension].map((row) => ({
                ...row,
                label: dimensionLabel(dimension, row.value),
              }));
              return (
                <BarList
                  key={dimension}
                  id={`chart-admin-search-${dimension}`}
                  question={question}
                  rows={rows.map((row) => ({
                    label: row.label,
                    detail: `${formatCount(row.impressions)} impressions · ${formatCount(row.clicks)} clicks`,
                    bars: [{ name: "Impressions", value: row.impressions, tone: "foreground" }],
                  }))}
                  table={{
                    caption: `Impressions and clicks by ${label.toLowerCase()}`,
                    head: [label, "Impressions", "Clicks"],
                    rows: rows.map((row) => [row.label, row.impressions, row.clicks]),
                  }}
                />
              );
            })}
          </div>
        )}
      </Read>
      <Read read={sitemap}>
        {(value) =>
          value ? (
            <SitemapStatus sitemap={value} />
          ) : (
            <Notice title="No sitemap status yet">
              The morning import reads what Google holds about the sitemap.
            </Notice>
          )
        }
      </Read>
      <Read read={coverage}>{(value) => <IndexCoverage {...value} />}</Read>
    </div>
  );
}
