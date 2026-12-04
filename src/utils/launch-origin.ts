const ORIGIN_KEY = "ludwig:launch-origin";
const CHANGED_EVENT = "ludwig:launch-origin";

const hubLabels: Record<string, string> = {
  "/": "the Desk",
  "/reverse-chess": "Reverse Chess",
  "/gears": "Gears",
  "/this-week": "This Week",
  "/puzzles": "the Collection",
};

/** Where a trail step's back link always goes, however the step was reached. Never stored as a launch origin. */
export const CASE_FILE_PATH = "/snowed-in";

const TYPE_PAGE = /^\/puzzles\/[a-z0-9-]+$/;
const SOLVE_PAGE = /^\/puzzles\/[a-z0-9-]+\/[^/]+$/;
const PLAY_PAGE = /^\/play(\/|$)/;

function guarded<T>(access: () => T, fallback: T): T {
  try {
    return access();
  } catch {
    return fallback;
  }
}

/** A page a puzzle is opened from: only these routes are ever stored or linked back to. */
function isLaunchPage(path: string) {
  return Object.hasOwn(hubLabels, path) || TYPE_PAGE.test(path);
}

function write(path: string | null) {
  guarded(() => {
    if (path === null) sessionStorage.removeItem(ORIGIN_KEY);
    else sessionStorage.setItem(ORIGIN_KEY, path);
  }, undefined);
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

function referrerPath() {
  if (!document.referrer) return null;
  const url = new URL(document.referrer);
  return url.origin === location.origin ? url.pathname : null;
}

/** Called on each route change and on the first load: remembers the last page a puzzle can be opened from, and forgets it when the player is not arriving from one. */
export function noteRoute(pathname: string, firstLoad: boolean) {
  if (isLaunchPage(pathname)) return write(pathname);
  if (PLAY_PAGE.test(pathname)) return;
  if (!SOLVE_PAGE.test(pathname)) return write(null);
  if (!firstLoad) return;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (
    navigation instanceof PerformanceNavigationTiming &&
    navigation.type === "reload"
  ) {
    return;
  }
  const from = referrerPath();
  if (from === null) return write(null);
  if (isLaunchPage(from)) write(from);
}

export function subscribeLaunchOrigin(onChange: () => void) {
  window.addEventListener(CHANGED_EVENT, onChange);
  return () => window.removeEventListener(CHANGED_EVENT, onChange);
}

export function readLaunchOrigin(): string | null {
  const path = guarded(() => sessionStorage.getItem(ORIGIN_KEY), null);
  return path !== null && isLaunchPage(path) ? path : null;
}

/** Where a solve page's back link goes: the page the puzzle was opened from (the case file, for a trail step), else its type page. A type page is linked only for a known type, by its name. */
export function backTarget(
  origin: string | null,
  typeKey: string,
  typeName: string,
  typeNames: Record<string, string>,
) {
  const own = { href: `/puzzles/${typeKey}`, label: `Back to ${typeName}` };
  if (origin === null) return own;
  if (origin === CASE_FILE_PATH) {
    return { href: CASE_FILE_PATH, label: "Back to the case file" };
  }
  if (Object.hasOwn(hubLabels, origin)) {
    return { href: origin, label: `Back to ${hubLabels[origin]}` };
  }
  const key = origin.slice("/puzzles/".length);
  return TYPE_PAGE.test(origin) && Object.hasOwn(typeNames, key)
    ? { href: origin, label: `Back to ${typeNames[key]}` }
    : own;
}
