import { SITE_URL } from "./site";

export const SEARCH_CONSOLE_SITE = "sc-domain:ludwigpuzzles.com";
export const SEARCH_CONSOLE_SITEMAP = `${SITE_URL}/sitemap.xml`;
/** The API keeps about 16 months, so asking from further back costs nothing and misses nothing. */
export const SEARCH_CONSOLE_HISTORY_DAYS = 500;
/** The most rows `searchanalytics.query` returns per page. */
export const SEARCH_CONSOLE_PAGE_SIZE = 25_000;

/** What a day's rows are broken down by besides query and page, as the API names them. */
export const SEARCH_DIMENSIONS = ["country", "device"] as const;
export type SearchDimension = (typeof SEARCH_DIMENSIONS)[number];

export const INDEX_VERDICTS = [
  "VERDICT_UNSPECIFIED",
  "PASS",
  "PARTIAL",
  "FAIL",
  "NEUTRAL",
] as const;

/** URL inspections per run, well inside the property's 2,000 a day. */
export const INSPECTION_BATCH = 200;
/** Inspections in flight at once, so a minute stays under the property's 600. */
export const INSPECTION_CONCURRENCY = 5;
/** A run stops after this many inspections in a row fail (quota, permission or outage). */
export const INSPECTION_FAILURE_LIMIT = 10;
/** The longest the import keeps starting new requests. */
export const SEARCH_IMPORT_BUDGET_MS = 100_000;
export const SEARCH_REQUEST_TIMEOUT_MS = 20_000;
/** The waits before each retry of a 5xx, a 429 or a timeout. A `Retry-After` replaces the wait. */
export const SEARCH_RETRY_DELAYS_MS = [1_000, 4_000];
/** A page that fails to be inspected is reported once it is this much older than the median page. */
export const SEARCH_STUCK_PAGE_DAYS = 7;
