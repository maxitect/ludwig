import { OUTAGE_DIGEST } from "./outage";

const publicPagePatterns = [
  /^\/$/,
  /^\/puzzles$/,
  /^\/puzzles\/[^/]+$/,
  /^\/reverse-chess$/,
  /^\/gears$/,
  /^\/this-week$/,
];

/** The opening tag only the signed-out account slot renders. A page is cached only if it contains it, so anything that read a session is never stored. The angle bracket makes it unforgeable: React escapes it in any user-supplied text, such as a display name. */
export const guestMarker = '<div data-guest-menu=""';

export function isCacheablePublicPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  return publicPagePatterns.some((pattern) => pattern.test(path));
}

export function isGuestResponseBody(body: string): boolean {
  // A page whose read failed in an outage can still arrive whole and with a 200, so the status says nothing.
  return body.includes(guestMarker) && !body.includes(OUTAGE_DIGEST);
}

export const SAVED_CACHE = "puzzles";
export const PICTURES_CACHE = "puzzle-pictures";
/** The scripts of earlier builds, kept while a saved page still names them. */
export const OLD_STATIC_CACHE = "previous-static";
export const SAVED_LIMIT = 40;
export const BUILD_HEADER = "x-saved-build";
/** The cookie notice version whose question a copy asks. */
export const NOTICE_HEADER = "x-saved-notice";
export const PICTURES_HEADER = "x-saved-pictures";
/** When a copy was last fetched or last opened, in milliseconds; on an old script, when it was last in the precache. */
export const FETCHED_HEADER = "x-saved-at";
export const OPENED_HEADER = "x-opened-at";
/** How many copies a day are fetched again after a deploy. */
export const REFRESH_LIMIT = 10;
export const WEEK_SET_PATH = "/api/week-set";

/** Messages a page sends the worker; it answers each with a `WorkerReply` on the port it was given. */
export type WorkerMessage =
  | { type: "save"; paths: string[]; daily?: boolean }
  | { type: "save-week" }
  | { type: "refresh" };

export type WorkerReply = { kept: string[] };

export function isSolvePath(pathname: string): boolean {
  return /^\/puzzles\/[^/]+\/[^/]+$/.test(pathname);
}

/** Marks the document as a copy, so the page can say so when it is served offline. */
export const asSavedCopy = (body: string) => body.replace("<html", "<html data-saved-copy");

/**
 * A copy made under an older cookie notice runs that build's scripts, which read a choice made under a newer one as none and
 * would ask the old question again. Offline nothing can be sent, so its banner is not shown.
 */
export const withoutNotice = (body: string) =>
  body.replace("</head>", '<style>[data-testid="consent-banner"]{display:none!important}</style></head>');

/** The pictures a solve page names, which are saved with it. */
export function pictureUrls(body: string): string[] {
  const matches = body.match(/\/(?:spot|scene)-difference\/[\w-]+\/[\w-]+\.(?:webp|png|jpg)/g);
  return [...new Set(matches)];
}
