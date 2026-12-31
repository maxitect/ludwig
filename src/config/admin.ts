export type AdminBucket = "day" | "week" | "month";

/** `?range=` values. A number is the count of London days ending today; `all` starts at the first day with any data. */
export const ADMIN_RANGES = [
  { value: "7", days: 7, bucket: "day", label: "7 days" },
  { value: "30", days: 30, bucket: "day", label: "30 days" },
  { value: "90", days: 90, bucket: "week", label: "90 days" },
  { value: "180", days: 180, bucket: "week", label: "6 months" },
  { value: "365", days: 365, bucket: "month", label: "1 year" },
  { value: "1825", days: 1825, bucket: "month", label: "5 years" },
  { value: "all", days: null, bucket: "month", label: "All time" },
] as const satisfies readonly {
  value: string;
  days: number | null;
  bucket: AdminBucket;
  label: string;
}[];
export type AdminRange = (typeof ADMIN_RANGES)[number]["value"];
export const DEFAULT_ADMIN_RANGE: AdminRange = "30";

/** An unknown `?range=` falls back to the default. */
export function parseAdminRange(value: string | string[] | undefined) {
  return (
    ADMIN_RANGES.find((range) => range.value === value)?.value ??
    DEFAULT_ADMIN_RANGE
  );
}

/** `?without=`: a country code to leave out of the traffic totals, or none. */
export function parseLeftOutCountry(value: string | string[] | undefined) {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value) ? value : undefined;
}

export const ADMIN_PATH = "/admin";
export const ADMIN_PAGES = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/traffic", label: "Traffic" },
  { href: "/admin/search", label: "Search" },
  { href: "/admin/pages", label: "Pages" },
  { href: "/admin/play", label: "Play" },
  { href: "/admin/journeys", label: "Journeys" },
  { href: "/admin/puzzles", label: "Puzzles" },
  { href: "/admin/accounts", label: "Accounts" },
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/admin/jobs", label: "Jobs" },
] as const;

export const TOP_PUZZLES_LIMIT = 10;
export const TOP_COUNTRIES_LIMIT = 10;
export const FUNNEL_LIMIT = 15;
export const TOP_PATHS_LIMIT = 15;
export const TOP_DIMENSION_LIMIT = 10;
export const ACCOUNTS_PAGE_SIZE = 25;
export const ACCOUNT_ATTEMPTS_LIMIT = 100;
export const SOLVERS_LIMIT = 50;
export const JOB_RUNS_LIMIT = 500;
export const FEEDBACK_LIST_LIMIT = 200;
export const SEARCH_ROWS_LIMIT = 50;
export const JOURNEYS_LIMIT = 200;

export const JOURNEY_PLAYS = ["started", "none"] as const;
export type JourneyPlay = (typeof JOURNEY_PLAYS)[number];

export const SEARCH_SORTS = ["clicks", "impressions", "ctr", "position"] as const;
export type SearchSort = (typeof SEARCH_SORTS)[number];
export type SearchOrder = { sort: SearchSort; descending: boolean };

/** More clicks, impressions and click-through come first; a smaller position is a better one. */
export const searchSortDescends = (sort: SearchSort) => sort !== "position";

export function parseSearchOrder(sort?: string | string[], direction?: string | string[]): SearchOrder {
  const known = SEARCH_SORTS.find((option) => option === sort) ?? "clicks";
  return {
    sort: known,
    descending: direction === "asc" ? false : direction === "desc" ? true : searchSortDescends(known),
  };
}

export const PAGES_ROWS_LIMIT = 200;
export const SEEN_NOT_CLICKED_LIMIT = 20;
/** The flagship hubs, each showing the starts and solves of the type it presents. */
export const HUB_TYPES: Record<string, string> = {
  "/gears": "gears",
  "/reverse-chess": "reverse-chess",
};

export const PAGES_SORTS = [
  "impressions",
  "clicks",
  "ctr",
  "position",
  "visitors",
  "pageViews",
  "starts",
  "startRate",
  "solves",
  "solveRate",
] as const;
export type PagesSort = (typeof PAGES_SORTS)[number];
export const PAGES_SHOWS = ["all", "puzzles", "types", "other"] as const;
export type PagesShow = (typeof PAGES_SHOWS)[number];
export type PagesOrder = { sort: PagesSort; descending: boolean; show: PagesShow };

export function parsePagesOrder(
  sort?: string | string[],
  direction?: string | string[],
  show?: string | string[],
): PagesOrder {
  const known = PAGES_SORTS.find((option) => option === sort) ?? "impressions";
  const descending =
    direction === "asc" ? false : direction === "desc" ? true : known !== "position";
  return { sort: known, descending, show: PAGES_SHOWS.find((option) => option === show) ?? "all" };
}

export const ACCOUNT_SORTS = [
  "created",
  "name",
  "email",
  "session",
  "started",
  "solved",
] as const;
export type AccountSort = (typeof ACCOUNT_SORTS)[number];

/** A group of fewer visitors than this is marked as too small to compare. */
export const SMALL_GROUP = 20;
