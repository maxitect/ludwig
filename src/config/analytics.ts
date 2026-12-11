/** Kinds of play event, in the order of `event_kinds.sort`. `takesPuzzle` mirrors the lookup row the trigger reads. */
export const EVENT_KINDS = [
  { key: "landing", takesPuzzle: false },
  { key: "puzzle_started", takesPuzzle: true },
  { key: "puzzle_solved", takesPuzzle: true },
  { key: "hint_used", takesPuzzle: true },
  { key: "shared", takesPuzzle: true },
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
export const EVENT_RETENTION_DAYS = 90;

export const EVENTS_PATH = "/api/events";
export const CONSENT_PATH = "/api/consent";
export const PRIVACY_PATH = "/about#privacy";

export const EVENTS_LIMIT_PREFIX = "events:";
/** A real visit sends a landing, a start, a few hints, a solve and a share, spread over minutes: only a burst is turned away. */
export const EVENTS_IP_LIMIT = { windowSeconds: 10, max: 8 };
export const CONSENT_IP_LIMIT = { windowSeconds: 60, max: 10 };

export const UTM_MAX_LENGTH = 64;
