import {
  DIRECT_LABEL,
  JOURNEY_HOST_MAX_LENGTH,
  JOURNEY_MAX_AGE_MINUTES,
  JOURNEY_MAX_STEPS,
  JOURNEY_PATH_MAX_LENGTH,
  JOURNEY_ROUTES,
  SEARCH_HOSTS,
  SEARCH_LABEL,
  VISIT_GAP_MINUTES,
} from "@/config/analytics";

const SEGMENT = "[A-Za-z0-9._~%-]+";
const routeMatchers = JOURNEY_ROUTES.map(
  (route) =>
    new RegExp(`^${route.replace(/\[[^/\]]+\]/g, SEGMENT).replace(/\//g, "\\/")}$`),
);

/** Whether a pathname is on the allow-list of routes whose visits are recorded, and short enough to store. Used by the client and again by the route handler. */
export const isRecordablePath = (path: string) =>
  path.length <= JOURNEY_PATH_MAX_LENGTH && routeMatchers.some((matcher) => matcher.test(path));

const GAP_MS = VISIT_GAP_MINUTES * 60_000;

export type JourneyStep = { path: string; at: number };
export type JourneyEntry = JourneyStep & { referrerHost?: string };
export type JourneyState = {
  lastPath: string | null;
  lastAt: number;
  entry: JourneyEntry | null;
  steps: JourneyStep[];
};
export type JourneyBatch = { entry?: JourneyEntry; steps: JourneyStep[] };

export const EMPTY_JOURNEY: JourneyState = { lastPath: null, lastAt: 0, entry: null, steps: [] };

/** Whether a page at `now` starts a new visit: the first one, or after the gap. */
export const startsVisit = (state: JourneyState, now: number) =>
  state.lastPath === null || now - state.lastAt > GAP_MS;

/** The state after the visitor reaches `path`. The same path again in a row is one step; the first page of a visit is the entry. */
export function visitPage(
  state: JourneyState,
  path: string,
  now: number,
  referrerHost?: string,
): JourneyState {
  if (startsVisit(state, now)) {
    return { lastPath: path, lastAt: now, entry: { path, at: now, referrerHost }, steps: [] };
  }
  if (path === state.lastPath) return { ...state, lastAt: now };
  return {
    ...state,
    lastPath: path,
    lastAt: now,
    steps: [...state.steps, { path, at: now }].slice(0, JOURNEY_MAX_STEPS),
  };
}

/** What is waiting to be sent, and the state once it has gone. The last path and time stay, so a reload is not a new visit. */
export function takeBatch(state: JourneyState): { batch: JourneyBatch | null; state: JourneyState } {
  if (!state.entry && state.steps.length === 0) return { batch: null, state };
  const batch: JourneyBatch = { steps: state.steps };
  if (state.entry) batch.entry = state.entry;
  return { batch, state: { ...state, entry: null, steps: [] } };
}

/** The hostname of a referrer URL, or undefined for none, an unreadable or overlong one, or the site itself. */
export function referrerHostOf(referrer: string, ownHost: string) {
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return host && host.length <= JOURNEY_HOST_MAX_LENGTH && host !== ownHost.toLowerCase()
      ? host
      : undefined;
  } catch {
    return undefined;
  }
}

export type JourneyRow = {
  kindKey: "entry" | "page_step";
  path: string;
  referrerHost: string | null;
  occurredAt: Date;
};

/** The rows a batch stores, in time order: paths off the allow-list and times outside the last hour (or from the future) are left out. */
export function journeyRows(batch: JourneyBatch, now = Date.now()): JourneyRow[] {
  const oldest = now - JOURNEY_MAX_AGE_MINUTES * 60_000;
  const newest = now + 60_000;
  const rows: JourneyRow[] = [
    ...(batch.entry
      ? [{ kindKey: "entry" as const, ...batch.entry }]
      : []),
    ...batch.steps.map((step) => ({ kindKey: "page_step" as const, ...step })),
  ]
    .filter(({ path, at }) => isRecordablePath(path) && at >= oldest && at <= newest)
    .map(({ kindKey, path, at, ...rest }) => ({
      kindKey,
      path,
      referrerHost: "referrerHost" in rest ? (rest.referrerHost ?? null) : null,
      occurredAt: new Date(at),
    }));
  return rows.sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
}

const isSearchHost = (host: string) =>
  SEARCH_HOSTS.some((name) =>
    name.includes(".")
      ? host === name || host.endsWith(`.${name}`)
      : host.split(".").includes(name),
  );

/** Where a visit came from: its tag if it arrived by a tagged link, else the referrer's host (search engines under one label), else direct. */
export function visitSource(tag: string | null, referrerHost: string | null) {
  if (tag) return tag;
  if (!referrerHost) return DIRECT_LABEL;
  return isSearchHost(referrerHost) ? SEARCH_LABEL : referrerHost;
}
