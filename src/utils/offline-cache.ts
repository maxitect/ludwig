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
  return body.includes(guestMarker);
}

export const SAVED_CACHE = "puzzles";
export const PICTURES_CACHE = "puzzle-pictures";
/** The scripts of earlier builds, kept while a saved page still names them. */
export const OLD_STATIC_CACHE = "previous-static";
export const SAVED_LIMIT = 40;
export const BUILD_HEADER = "x-saved-build";
export const PICTURES_HEADER = "x-saved-pictures";
export const WEEK_SET_PATH = "/api/week-set";

/** Messages a page sends the worker; it answers each with a `WorkerReply` on the port it was given. */
export type WorkerMessage =
  | { type: "save"; paths: string[]; renew?: boolean }
  | { type: "save-week" }
  | { type: "refresh" };

export type WorkerReply = { kept: string[] };

export function isSolvePath(pathname: string): boolean {
  return /^\/puzzles\/[^/]+\/[^/]+$/.test(pathname);
}

/** The pictures a solve page names, which are saved with it. */
export function pictureUrls(body: string): string[] {
  const matches = body.match(/\/(?:spot|scene)-difference\/[\w-]+\/[\w-]+\.(?:webp|png|jpg)/g);
  return [...new Set(matches)];
}
