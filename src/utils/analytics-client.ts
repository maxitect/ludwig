import {
  CONSENT_PATH,
  type EVENT_KINDS,
  EVENTS_MAX_RETRIES,
  EVENTS_PATH,
  EVENTS_RETRY_MS,
  INSTALL_KINDS,
  JOURNEY_MAX_STEPS,
  JOURNEY_STORAGE_KEY,
  NOT_COUNTED_KEY,
  NOTICE_VERSION,
  UTM_MAX_LENGTH,
} from "@/config/analytics";
import { ADMIN_PATH } from "@/config/admin";
import {
  clearVisitorId,
  readConsent,
  readUnsentGrant,
  readVisitorId,
  writeConsent,
  writeVisitorId,
} from "./consent";
import { isStandalone } from "./install-platform";
import {
  EMPTY_JOURNEY,
  isRecordablePath,
  referrerHostOf,
  startsVisit,
  takeBatch,
  visitPage,
  type JourneyState,
} from "./journey";

type Landing = {
  kind: "landing";
  utmSource: string;
  utmMedium?: string;
  utmCampaign?: string;
};
type PuzzleEvent = {
  kind: "puzzle_started" | "puzzle_solved" | "hint_used" | "shared" | "printed";
  puzzleId: string;
  /** The row's id, given here so that sending the event again cannot store it twice. */
  id?: string;
};
/** The kinds that carry only their context: the installed app's and the prompts'. */
type AppEvent = {
  kind: Extract<
    (typeof EVENT_KINDS)[number],
    { takesPuzzle: false; takesUtm: false; takesPath: false }
  >["key"];
};
export type TrackedEvent = Landing | PuzzleEvent | AppEvent;

/** Set on `<html>` by the root layout: events are sent on production only (the T176 rule). */
export const analyticsOn = () =>
  document.documentElement.dataset.analytics === "on";

/** When this browser was switched off on `/admin`, or null while it is counted. */
export function notCountedSince() {
  try {
    return localStorage.getItem(NOT_COUNTED_KEY);
  } catch {
    return null;
  }
}

export const eventsCounted = () => analyticsOn() && !notCountedSince();

/** Web Analytics' `beforeSend`: no view of an `/admin` page, and none at all from a browser switched off. */
export function countedPageView<T extends { url: string }>(event: T) {
  const { pathname } = new URL(event.url);
  const admin = pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);
  return admin || notCountedSince() ? null : event;
}

/** Every event says whether it came from the installed app, read as it goes out. */
const serialise = (path: string, body: object) =>
  JSON.stringify(path === EVENTS_PATH ? { ...body, standalone: isStandalone() } : body);

const postInit = (json: string): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: json,
  keepalive: true,
});

function post(path: string, body: object) {
  if (path === EVENTS_PATH && notCountedSince()) return Promise.resolve();
  const json = serialise(path, body);
  const sent = navigator.sendBeacon?.(
    path,
    new Blob([json], { type: "application/json" }),
  );
  if (sent) return Promise.resolve();
  return fetch(path, postInit(json))
    .then(() => undefined)
    .catch(() => undefined);
}

let pendingLanding: Landing | null = null;
/** The last consent write, and whether it reached the server: events wait for it, so a visitor row exists before an event names it. Null until something asks. */
let consentRecorded: Promise<boolean> | null = null;

/** Sends the grant again, once a page load, when an earlier page's never reached the server (offline or rate limited). */
export function settleConsent() {
  if (consentRecorded) return consentRecorded;
  consentRecorded = Promise.resolve(true);
  const at = readUnsentGrant();
  const visitorId = readVisitorId();
  if (at && visitorId && analyticsOn()) recordGrant(visitorId, at);
  return consentRecorded;
}

const identified = (event: TrackedEvent) => {
  const visitorId = readConsent() === "granted" ? readVisitorId() : null;
  return visitorId ? { ...event, visitorId } : event;
};

function send(event: TrackedEvent) {
  return settleConsent().then(() => post(EVENTS_PATH, identified(event)));
}

/** `consented` is the choice when the event happened: one from before Accept stays anonymous however late it goes. */
type Play = { event: PuzzleEvent; consented: boolean };
const playBody = ({ event, consented }: Play) => (consented ? identified(event) : event);

/**
 * Play events the server did not take. A beacon says nothing about delivery, so these go by `fetch`: a start lost
 * offline or to the limiter would leave its solve counted alone. Held in memory only, never stored on the device.
 */
const unsent = new Set<Play>();
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let retries = 0;

/** Each round without a success waits twice as long as the last. After the final one, held events wait for a success or a reconnection. */
function scheduleRetry() {
  if (retryTimer || unsent.size === 0 || retries === EVENTS_MAX_RETRIES) return;
  retryTimer = setTimeout(retryUnsent, EVENTS_RETRY_MS * 2 ** retries++);
}

/** The server is taking events: a long wait is cut short, and the first, short one is left to run. */
function resetRetries() {
  if (retries > 1) {
    clearTimeout(retryTimer);
    retryTimer = undefined;
  }
  retries = 0;
}

async function sendPlay(play: Play) {
  await settleConsent();
  if (notCountedSince()) return;
  const status = await fetch(EVENTS_PATH, postInit(serialise(EVENTS_PATH, playBody(play)))).then(
    (response) => response.status,
    () => null,
  );
  if (notCountedSince()) return;
  if (status === null || status === 429 || status >= 500) unsent.add(play);
  else resetRetries();
  scheduleRetry();
}

/** Sends what is held again, oldest first. */
function retryUnsent() {
  clearTimeout(retryTimer);
  retryTimer = undefined;
  const held = [...unsent];
  unsent.clear();
  held.forEach(sendPlay);
}

function reconnected() {
  retries = 0;
  retryUnsent();
}

/** Sends a landing that was held back while the visitor had not chosen: tied to the visitor if they accepted, anonymous otherwise. */
export function flushPendingLanding() {
  if (!pendingLanding) return;
  const landing = pendingLanding;
  pendingLanding = null;
  markLanding(landing);
  send(landing);
}

const countedListeners = new Set<() => void>();

/** Drops what is waiting to be sent, so switching the browser back on cannot send it late. */
function dropHeld() {
  unsent.clear();
  pendingLanding = null;
  dropJourney();
}

function switchedElsewhere({ key, newValue }: StorageEvent) {
  if (key === NOT_COUNTED_KEY && newValue) dropHeld();
}

/** The owner's switch on `/admin`, kept in this browser. Without storage it stays counted, and reads back so. */
export function setBrowserCounted(counted: boolean) {
  try {
    if (counted) localStorage.removeItem(NOT_COUNTED_KEY);
    else localStorage.setItem(NOT_COUNTED_KEY, new Date().toISOString());
  } catch {
    // no storage
  }
  if (notCountedSince()) dropHeld();
  countedListeners.forEach((listener) => listener());
}

export function subscribeCounted(listener: () => void) {
  countedListeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    countedListeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

let journey: JourneyState | null = null;
let documentStarted = false;

function storedJourney(): JourneyState {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(JOURNEY_STORAGE_KEY) ?? "null");
    if (stored && typeof stored === "object" && "lastPath" in stored && "steps" in stored) {
      return stored as JourneyState;
    }
  } catch {
    // no storage, or not ours: start again
  }
  return EMPTY_JOURNEY;
}

/** Kept in memory until the visitor accepts: only then is it also kept in the tab, so a reload does not lose it. */
function loadJourney() {
  journey ??= readConsent() === "granted" ? storedJourney() : EMPTY_JOURNEY;
  return journey;
}

function saveJourney(state: JourneyState) {
  journey = state;
  if (readConsent() !== "granted") return;
  try {
    sessionStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // no storage: a reload may lose the steps not yet sent
  }
}

/** Forgets the buffered journey, in memory and in the tab. */
function dropJourney() {
  journey = EMPTY_JOURNEY;
  try {
    sessionStorage.removeItem(JOURNEY_STORAGE_KEY);
  } catch {
    // nothing stored
  }
}

/**
 * Sends the waiting entry and page steps in one request, after the consent write, for a visitor who accepted. Nothing
 * otherwise. The tab keeps the batch until the request goes, so a page left before the consent write answers (which
 * cuts that write off on this page) sends it from the next page instead of losing it.
 */
export function flushJourney() {
  if (!analyticsOn() || readConsent() !== "granted" || !readVisitorId()) return;
  const { batch, state } = takeBatch(loadJourney());
  if (!batch) return;
  journey = state;
  void settleConsent().then((recorded) => {
    if (!recorded) return;
    saveJourney(loadJourney());
    const visitorId = readConsent() === "granted" ? readVisitorId() : null;
    if (visitorId) return post(EVENTS_PATH, { kind: "journey", visitorId, ...batch });
  });
}

/** Notes a page the visitor reached. Held in memory until they accept, and not at all once they reject. Does nothing off production. */
export function trackPage(path: string, now = Date.now()) {
  if (!eventsCounted() || !isRecordablePath(path) || readConsent() === "rejected") return;
  const current = loadJourney();
  if (startsVisit(current, now) || current.steps.length === JOURNEY_MAX_STEPS) flushJourney();
  const referrer =
    documentStarted || !document.referrer
      ? undefined
      : referrerHostOf(document.referrer, location.hostname);
  documentStarted = true;
  saveJourney(visitPage(loadJourney(), path, now, referrer));
}

/** Sends a play event, or holds a landing until the banner is answered. Does nothing off production. */
export function trackEvent(event: TrackedEvent) {
  if (!eventsCounted()) return;
  if (event.kind === "landing") {
    if (readConsent() === "undecided") {
      pendingLanding = event;
      return;
    }
    return void send(event);
  }
  // The installed app's and the prompts' events leave a held landing waiting. Only the app's carry the ID: the cookie notice does not name prompts.
  if (!("puzzleId" in event)) {
    if (INSTALL_KINDS.some((kind) => kind === event.kind)) return void send(event);
    return void post(EVENTS_PATH, event);
  }
  flushPendingLanding();
  flushJourney();
  // Absent on a browser too old for `randomUUID`, whose repeats are then not told apart.
  const named = { ...event, id: crypto.randomUUID?.() };
  void sendPlay({ event: named, consented: readConsent() === "granted" });
}

const tag = (value: string | null) => {
  const cleaned = value?.trim().toLowerCase() ?? "";
  return cleaned.length <= UTM_MAX_LENGTH && /^[a-z0-9][a-z0-9._~-]*$/.test(cleaned)
    ? cleaned
    : undefined;
};

/** The campaign a URL's query carries, or null without a usable `utm_source`. */
export function landingFromSearch(search: string): Landing | null {
  const params = new URLSearchParams(search);
  const utmSource = tag(params.get("utm_source"));
  if (!utmSource) return null;
  return {
    kind: "landing",
    utmSource,
    utmMedium: tag(params.get("utm_medium")),
    utmCampaign: tag(params.get("utm_campaign")),
  };
}

const landingsSeen = new Set<string>();
const landingKey = (landing: Landing) =>
  `ludwig:landing:${landing.utmSource}:${landing.utmMedium ?? ""}:${landing.utmCampaign ?? ""}`;

/** Keeps a tab-session mark for a landing, only for a visitor who accepted: storing it otherwise would need that consent. */
function markLanding(landing: Landing) {
  if (readConsent() !== "granted") return;
  try {
    sessionStorage.setItem(landingKey(landing), "1");
  } catch {
    // no storage: a reload may count the landing again
  }
}

function markedLanding(landing: Landing) {
  try {
    return sessionStorage.getItem(landingKey(landing)) !== null;
  } catch {
    return false;
  }
}

/** Records a landing once per page load, and once per tab session for a visitor who accepted. */
export function trackLanding(landing: Landing) {
  const key = landingKey(landing);
  if (landingsSeen.has(key) || markedLanding(landing)) return;
  landingsSeen.add(key);
  markLanding(landing);
  trackEvent(landing);
}

let launchChecked = false;

/**
 * Records one `app_opened` a launch: the first document of an installed app, reached by a fresh navigation from outside
 * the site. A reload, a step back and a move within the app are none. It reads only what the page already holds, so a
 * visitor who has not accepted has nothing stored for it.
 */
export function trackAppLaunch() {
  if (launchChecked) return;
  launchChecked = true;
  if (!analyticsOn() || !isStandalone()) return;
  const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (navigation?.type !== "navigate" || document.referrer.startsWith(`${location.origin}/`)) return;
  trackEvent({ kind: "app_opened" });
}

/** Posts the choice and waits for the answer, unlike a beacon, so the events that follow find the visitor row. */
function recordConsent(action: "grant" | "withdraw" | "forget", visitorId: string) {
  if (!analyticsOn()) return;
  consentRecorded = fetch(CONSENT_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, visitorId, noticeVersion: NOTICE_VERSION }),
    keepalive: true,
  }).then(
    (response) => response.ok,
    () => false,
  );
}

/** Records a grant, and drops the cookie's mark that it is unsent once the server has it, unless the choice has changed since. */
function recordGrant(visitorId: string, at: number) {
  recordConsent("grant", visitorId);
  void consentRecorded?.then((recorded) => {
    if (recorded && readUnsentGrant() === at) writeConsent("granted", at);
  });
}

/** Sets the visitor cookie and records the consent before any held landing or later event goes out, so they are tied to the visitor. */
export function acceptCookies() {
  const visitorId = readVisitorId() ?? crypto.randomUUID();
  writeVisitorId(visitorId);
  const at = Date.now();
  writeConsent("granted", at, analyticsOn());
  recordGrant(visitorId, at);
  saveJourney(loadJourney());
  flushPendingLanding();
}

/** Declining, or withdrawing after accepting: the cookie goes at once and identified events stop. */
export function rejectCookies() {
  const visitorId = readVisitorId();
  clearVisitorId();
  writeConsent("rejected");
  dropJourney();
  if (visitorId) recordConsent("withdraw", visitorId);
  flushPendingLanding();
}

/** Erasure: the visitor's rows and the cookie go, and the choice becomes "rejected". */
export function forgetMe() {
  const visitorId = readVisitorId();
  clearVisitorId();
  writeConsent("rejected");
  dropJourney();
  if (visitorId) recordConsent("forget", visitorId);
}

/**
 * Sends a landing still held when the page is left, as an anonymous event, and the visit's entry and page steps. Play
 * events the server did not take go again here, and stay held in case the page comes back: a repeat is stored once.
 */
export function flushOnLeave() {
  const flush = () => {
    flushPendingLanding();
    flushJourney();
    unsent.forEach((play) => post(EVENTS_PATH, playBody(play)));
  };
  const hidden = () => {
    if (document.visibilityState === "hidden") flush();
  };
  addEventListener("pagehide", flush);
  addEventListener("online", reconnected);
  addEventListener("storage", switchedElsewhere);
  document.addEventListener("visibilitychange", hidden);
  return () => {
    removeEventListener("pagehide", flush);
    removeEventListener("online", reconnected);
    removeEventListener("storage", switchedElsewhere);
    document.removeEventListener("visibilitychange", hidden);
  };
}
