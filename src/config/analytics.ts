const NONE = {
  takesPuzzle: false,
  takesUtm: false,
  takesVisitor: false,
  takesPath: false,
  takesReferrer: false,
} as const;

/**
 * Kinds of event, in the order of `event_kinds.sort`. The flags mirror the lookup row `trg_events_require_kind_columns`
 * reads: a flagged column is required (the referrer, which a direct arrival lacks, only allowed) and any other is forbidden.
 */
export const EVENT_KINDS = [
  { key: "landing", ...NONE, takesUtm: true },
  { key: "puzzle_started", ...NONE, takesPuzzle: true },
  { key: "puzzle_solved", ...NONE, takesPuzzle: true },
  { key: "hint_used", ...NONE, takesPuzzle: true },
  { key: "shared", ...NONE, takesPuzzle: true },
  { key: "printed", ...NONE, takesPuzzle: true },
  { key: "entry", ...NONE, takesVisitor: true, takesPath: true, takesReferrer: true },
  { key: "page_step", ...NONE, takesVisitor: true, takesPath: true },
  { key: "install_offered", ...NONE },
  { key: "install_prompted", ...NONE },
  { key: "installed", ...NONE },
  { key: "app_opened", ...NONE },
  { key: "prompt_solves_shown", ...NONE },
  { key: "prompt_solves_followed", ...NONE },
  { key: "prompt_solves_signed_up", ...NONE },
  { key: "prompt_streak_shown", ...NONE },
  { key: "prompt_streak_followed", ...NONE },
  { key: "prompt_streak_signed_up", ...NONE },
  { key: "prompt_resume_shown", ...NONE },
  { key: "prompt_resume_followed", ...NONE },
  { key: "prompt_resume_signed_up", ...NONE },
  { key: "prompt_casebook_shown", ...NONE },
  { key: "prompt_casebook_followed", ...NONE },
  { key: "prompt_casebook_signed_up", ...NONE },
  { key: "prompt_daily_email_shown", ...NONE },
  { key: "prompt_daily_email_followed", ...NONE },
  { key: "prompt_daily_email_signed_up", ...NONE },
  { key: "prompt_account_email_shown", ...NONE },
  { key: "prompt_account_email_followed", ...NONE },
  { key: "signup_email_ticked", ...NONE },
] as const;

export type EventKindKey = (typeof EVENT_KINDS)[number]["key"];

export const DEVICE_TYPES = ["desktop", "mobile", "tablet"] as const;

/** Local storage: when the owner switched this browser off on `/admin`. While it is there, nothing from it is counted. */
export const NOT_COUNTED_KEY = "ludwig:not-counted";
/** The first full day on which `/admin` page views are not sent and a browser can be switched off. */
export const OWN_VISITS_FROM = "2027-01-01";

export const CONSENT_COOKIE = "ludwig_consent";
export const VISITOR_COOKIE = "ludwig_vid";

/** Raise it when the wording or the purposes change: every visitor is then asked again. */
export const NOTICE_VERSION = 3;
/** The first notice that names installing and opening the app: visitors are compared by it only from their consent to it. */
export const INSTALL_NOTICE_VERSION = 3;

/** The installed app's kinds: with consent they carry the visitor ID, which the other kinds without a puzzle never do. */
export const INSTALL_KINDS = ["install_offered", "install_prompted", "installed", "app_opened"] as const;

export const CONSENT_COOKIE_DAYS = 365;
export const VISITOR_COOKIE_MONTHS = 13;
/** How long a consented visitor and its consent records are kept: the cookie's own life. */
export const VISITOR_RETENTION_MONTHS = VISITOR_COOKIE_MONTHS;

/** The Web Analytics dimensions kept per day, in display order. They are the API's own `by` names. */
export const WEB_DIMENSIONS = [
  "referrerHostname",
  "country",
  "deviceType",
  "osName",
  "browserName",
  "route",
] as const;
export type WebDimension = (typeof WEB_DIMENSIONS)[number];

export const EVENTS_PATH = "/api/events";
export const CONSENT_PATH = "/api/consent";
export const PRIVACY_PATH = "/privacy";
export const COOKIES_PATH = "/cookies";

export const EVENTS_LIMIT_PREFIX = "events:";
/**
 * A player revealing cell after cell sends well over one event a second, and whatever is turned away takes the solve
 * behind it with it, so this stops only a script.
 */
export const EVENTS_IP_LIMIT = { windowSeconds: 10, max: 60 };
/** How long a play event the server did not take waits before it is first sent again, and how many rounds follow. */
export const EVENTS_RETRY_MS = 15_000;
export const EVENTS_MAX_RETRIES = 6;
export const CONSENT_IP_LIMIT = { windowSeconds: 60, max: 10 };

export const UTM_MAX_LENGTH = 64;

/** A visit ends after this long without an event, on the client and where a visit is derived on read. */
export const VISIT_GAP_MINUTES = 30;
/** Page steps one request carries, and how far back a step's recorded time may be. */
export const JOURNEY_MAX_STEPS = 30;
export const JOURNEY_MAX_AGE_MINUTES = 60;
export const JOURNEY_PATH_MAX_LENGTH = 150;
export const JOURNEY_HOST_MAX_LENGTH = 100;
/** A batch of 30 paths with their times; every other event body keeps the 2,048-byte cap. */
export const JOURNEY_BODY_BYTES = 8192;
export const JOURNEY_STORAGE_KEY = "ludwig:journey";

/**
 * The only routes whose path is recorded, as Next route patterns (`[x]` is one segment). Everything not listed is left
 * out, so a new route is never recorded by accident; `journey-paths.test.ts` makes every route in the app answer for itself.
 */
export const JOURNEY_ROUTES = [
  "/",
  "/about",
  "/about/how-its-made",
  "/casebook",
  "/cookies",
  "/desk",
  "/feedback",
  "/gears",
  "/ludwig-puzzles",
  "/play",
  "/play/[kind]",
  "/print",
  "/privacy",
  "/puzzles",
  "/puzzles/[type]",
  "/puzzles/[type]/[slug]",
  "/reverse-chess",
  "/snowed-in",
  "/this-week",
] as const;

/** Hosts whose referrals are grouped under one "search" label. */
export const SEARCH_HOSTS = [
  "google",
  "bing.com",
  "duckduckgo.com",
  "ecosia.org",
  "yahoo.com",
  "search.brave.com",
  "yandex",
  "baidu.com",
  "startpage.com",
  "qwant.com",
] as const;
export const SEARCH_LABEL = "search";
export const DIRECT_LABEL = "direct";

export const VERCEL_TEAM_ID = "team_711GDPInJ7HPDPbaBtUXNPZh";
export const VERCEL_PROJECT_ID = "prj_LjiTaW3OEqx9y01sCWPpXeBUM86I";
/** Hobby keeps 31 days of Web Analytics. */
export const WEB_ANALYTICS_WINDOW_DAYS = 31;
/** Web Analytics went live on this day; the API answers zero for earlier ones, which would read as no traffic. */
export const WEB_ANALYTICS_FIRST_DAY = "2026-11-27";
/** The API's `limit` cap: a day keeps its top 100 paths and top 100 values of each dimension. */
export const WEB_ANALYTICS_ROW_LIMIT = 100;
