import {
  CONSENT_PATH,
  EVENTS_PATH,
  NOTICE_VERSION,
  UTM_MAX_LENGTH,
} from "@/config/analytics";
import {
  clearVisitorId,
  readConsent,
  readVisitorId,
  writeConsent,
  writeVisitorId,
} from "./consent";

type Landing = {
  kind: "landing";
  utmSource: string;
  utmMedium?: string;
  utmCampaign?: string;
};
type PuzzleEvent = {
  kind: "puzzle_started" | "puzzle_solved" | "hint_used" | "shared";
  puzzleId: string;
};
export type TrackedEvent = Landing | PuzzleEvent;

/** Set on `<html>` by the root layout: events are sent on production only (the T176 rule). */
export const analyticsOn = () =>
  document.documentElement.dataset.analytics === "on";

function post(path: string, body: object) {
  const json = JSON.stringify(body);
  const sent = navigator.sendBeacon?.(
    path,
    new Blob([json], { type: "application/json" }),
  );
  if (sent) return Promise.resolve();
  return fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: json,
    keepalive: true,
  })
    .then(() => undefined)
    .catch(() => undefined);
}

let pendingLanding: Landing | null = null;

function send(event: TrackedEvent) {
  const visitorId = readConsent() === "granted" ? readVisitorId() : null;
  return post(EVENTS_PATH, visitorId ? { ...event, visitorId } : event);
}

/** Sends a landing that was held back while the visitor had not chosen: tied to the visitor if they accepted, anonymous otherwise. */
export function flushPendingLanding() {
  if (!pendingLanding) return;
  const landing = pendingLanding;
  pendingLanding = null;
  send(landing);
}

/** Sends a play event, or holds a landing until the banner is answered. Does nothing off production. */
export function trackEvent(event: TrackedEvent) {
  if (!analyticsOn()) return;
  if (event.kind === "landing") {
    if (readConsent() === "undecided") {
      pendingLanding = event;
      return;
    }
    return void send(event);
  }
  flushPendingLanding();
  send(event);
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

/** Records a landing once per tab session, so a reload or a back navigation does not count it again. */
export function trackLanding(landing: Landing) {
  const key = `ludwig:landing:${landing.utmSource}:${landing.utmMedium ?? ""}:${landing.utmCampaign ?? ""}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // no storage: the event is sent, and a reload may repeat it
  }
  trackEvent(landing);
}

const consentBody = (action: "grant" | "withdraw" | "forget", visitorId: string) => ({
  action,
  visitorId,
  noticeVersion: NOTICE_VERSION,
});

/** Sets the visitor cookie and records the consent before any held landing or later event goes out, so they are tied to the visitor. */
export async function acceptCookies() {
  const visitorId = readVisitorId() ?? crypto.randomUUID();
  writeVisitorId(visitorId);
  writeConsent("granted");
  if (analyticsOn()) await post(CONSENT_PATH, consentBody("grant", visitorId));
  flushPendingLanding();
}

/** Declining, or withdrawing after accepting: the cookie goes at once and identified events stop. */
export function rejectCookies() {
  const visitorId = readVisitorId();
  clearVisitorId();
  writeConsent("rejected");
  if (visitorId && analyticsOn()) post(CONSENT_PATH, consentBody("withdraw", visitorId));
  flushPendingLanding();
}

/** Erasure: the visitor's rows and the cookie go, and the choice becomes "rejected". */
export function forgetMe() {
  const visitorId = readVisitorId();
  clearVisitorId();
  writeConsent("rejected");
  if (visitorId && analyticsOn()) post(CONSENT_PATH, consentBody("forget", visitorId));
}

/** Sends a landing still held when the page is left, as an anonymous event. */
export function flushOnLeave() {
  const flush = () => flushPendingLanding();
  const hidden = () => {
    if (document.visibilityState === "hidden") flush();
  };
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", hidden);
  return () => {
    removeEventListener("pagehide", flush);
    document.removeEventListener("visibilitychange", hidden);
  };
}
