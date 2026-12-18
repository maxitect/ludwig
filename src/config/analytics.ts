/** Kinds of play event, in the order of `event_kinds.sort`. `takesPuzzle` mirrors the lookup row the trigger reads. */
export const EVENT_KINDS = [
  { key: "landing", takesPuzzle: false },
  { key: "puzzle_started", takesPuzzle: true },
  { key: "puzzle_solved", takesPuzzle: true },
  { key: "hint_used", takesPuzzle: true },
  { key: "shared", takesPuzzle: true },
  { key: "printed", takesPuzzle: true },
] as const;

export type EventKindKey = (typeof EVENT_KINDS)[number]["key"];

export const DEVICE_TYPES = ["desktop", "mobile", "tablet"] as const;

export const CONSENT_COOKIE = "ludwig_consent";
export const VISITOR_COOKIE = "ludwig_vid";

/** Raise it when the wording or the purposes change: every visitor is then asked again. */
export const NOTICE_VERSION = 1;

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
/** A real visit sends a landing, a start, a few hints, a solve and a share, spread over minutes: only a burst is turned away. */
export const EVENTS_IP_LIMIT = { windowSeconds: 10, max: 8 };
export const CONSENT_IP_LIMIT = { windowSeconds: 60, max: 10 };

export const UTM_MAX_LENGTH = 64;

export const VERCEL_TEAM_ID = "team_711GDPInJ7HPDPbaBtUXNPZh";
export const VERCEL_PROJECT_ID = "prj_LjiTaW3OEqx9y01sCWPpXeBUM86I";
/** Hobby keeps 31 days of Web Analytics. */
export const WEB_ANALYTICS_WINDOW_DAYS = 31;
/** Web Analytics went live on this day; the API answers zero for earlier ones, which would read as no traffic. */
export const WEB_ANALYTICS_FIRST_DAY = "2026-11-27";
/** The API's `limit` cap: a day keeps its top 100 paths and top 100 values of each dimension. */
export const WEB_ANALYTICS_ROW_LIMIT = 100;
