import {
  HUB_TYPES,
  PAGES_ROWS_LIMIT,
  SEEN_NOT_CLICKED_LIMIT,
  type PagesOrder,
} from "@/config/admin";

/** Where every page of another host of the Domain property is counted. */
export const OTHER_HOSTS = "Other hosts";

export type SearchFigures = { clicks: number; impressions: number; position: number | null };
export type TrafficFigures = { visitors: number; pageViews: number };
/** `viewedStarts` are a puzzle's starts on the days that have its page views stored, the only ones a start rate can use. */
export type PlayFigures = { starts: number; solves: number; viewedStarts?: number };

/** One source's figures per path, or null when the source could not be read. */
export type PageSources = {
  search: Map<string, SearchFigures> | null;
  traffic: Map<string, TrafficFigures> | null;
  play: Map<string, PlayFigures> | null;
};

export type PageKind = "puzzle" | "type" | "other";

/** A puzzle is `/puzzles/<type>/<slug>`; a type page is `/puzzles/<type>` or one of the flagship hubs. */
export function classifyPath(path: string): { kind: PageKind; typeKey?: string; slug?: string } {
  const [, root, typeKey, slug, ...rest] = path.split("/");
  if (root === "puzzles" && typeKey && slug && rest.length === 0) return { kind: "puzzle", typeKey, slug };
  if (root === "puzzles" && typeKey && !slug) return { kind: "type", typeKey };
  if (path in HUB_TYPES) return { kind: "type", typeKey: HUB_TYPES[path] };
  return { kind: "other" };
}

const rate = (part: number | null, whole: number | null) =>
  part === null || !whole ? null : part / whole;

export type PageRow = {
  path: string;
  kind: PageKind;
  typeKey?: string;
  slug?: string;
  impressions: number;
  clicks: number;
  ctr: number | null;
  position: number | null;
  visitors: number;
  pageViews: number;
  starts: number | null;
  solves: number | null;
  startRate: number | null;
  solveRate: number | null;
};

function rowOf(path: string, { search, traffic, play }: PageSources): PageRow {
  const { kind, typeKey, slug } = classifyPath(path);
  const s = search?.get(path);
  const t = traffic?.get(path);
  const p = kind === "other" ? undefined : play?.get(path);
  const hasPlay = kind !== "other";
  const starts = hasPlay ? (p?.starts ?? 0) : null;
  const solves = hasPlay ? (p?.solves ?? 0) : null;
  const pageViews = t?.pageViews ?? 0;
  return {
    path,
    kind,
    typeKey,
    slug,
    impressions: s?.impressions ?? 0,
    clicks: s?.clicks ?? 0,
    ctr: rate(s?.clicks ?? 0, s?.impressions ?? 0),
    position: s?.position ?? null,
    visitors: t?.visitors ?? 0,
    pageViews,
    starts,
    solves,
    startRate: kind === "puzzle" ? rate(play ? (p?.viewedStarts ?? 0) : null, pageViews) : null,
    solveRate: rate(solves, starts),
  };
}

/** One row per path any readable source holds. A source that failed contributes no rows. */
export function joinPages(sources: PageSources) {
  const paths = new Set([
    ...(sources.search?.keys() ?? []),
    ...(sources.traffic?.keys() ?? []),
    ...(sources.play?.keys() ?? []),
  ]);
  return [...paths].map((path) => rowOf(path, sources));
}

const SHOWN: Record<PagesOrder["show"], (row: PageRow) => boolean> = {
  all: () => true,
  puzzles: ({ kind }) => kind === "puzzle",
  types: ({ kind }) => kind === "type",
  other: ({ kind }) => kind === "other",
};

/** Filtered, sorted (blanks last, then by path) and cut to the first rows. */
export function arrangePages(rows: PageRow[], { sort, descending, show }: PagesOrder) {
  const direction = descending ? -1 : 1;
  return rows
    .filter(SHOWN[show])
    .toSorted((a, b) => {
      const [x, y] = [a[sort], b[sort]];
      if (x === null || y === null) return x === y ? a.path.localeCompare(b.path) : x === null ? 1 : -1;
      return direction * (x - y) || a.path.localeCompare(b.path);
    })
    .slice(0, PAGES_ROWS_LIMIT);
}

const first = (position: number) => position <= 10;

/**
 * Pages in search's first page by average position whose click-through is below the median of the pages that have
 * impressions, most seen first. The other hosts' row is not a page and is left out.
 */
export function seenNotClicked(rows: PageRow[]) {
  const seen = rows.filter(({ impressions, path }) => impressions > 0 && path !== OTHER_HOSTS);
  const rates = seen.map(({ ctr }) => ctr!).toSorted((a, b) => a - b);
  if (rates.length === 0) return { median: null, rows: [] };
  const mid = Math.floor(rates.length / 2);
  const median = rates.length % 2 ? rates[mid] : (rates[mid - 1] + rates[mid]) / 2;
  return {
    median,
    rows: seen
      .filter(({ position, ctr }) => position !== null && first(position) && ctr! < median)
      .toSorted((a, b) => b.impressions - a.impressions || a.path.localeCompare(b.path))
      .slice(0, SEEN_NOT_CLICKED_LIMIT),
  };
}
