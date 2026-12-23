import {
  CONSENT_COOKIE,
  CONSENT_COOKIE_DAYS,
  NOTICE_VERSION,
  VISITOR_COOKIE,
  VISITOR_COOKIE_MONTHS,
} from "@/config/analytics";

export type Consent = "granted" | "rejected" | "undecided";

function cookieValue(cookies: string, name: string) {
  for (const part of cookies.split("; ")) {
    const separator = part.indexOf("=");
    if (part.slice(0, separator) === name) return part.slice(separator + 1);
  }
  return null;
}

/** The choice stored in the consent cookie, or "undecided" when there is none or it was made for an older notice. */
export function parseConsent(cookies: string, version = NOTICE_VERSION): Consent {
  const [decision, stored] = (cookieValue(cookies, CONSENT_COOKIE) ?? "").split(".");
  if (Number(stored) !== version) return "undecided";
  return decision === "granted" || decision === "rejected" ? decision : "undecided";
}

/** When Accept was pressed, in milliseconds, while the server has not confirmed it. Null once it has, and for any other choice. */
export function parseUnsentGrant(cookies: string) {
  const at = Number((cookieValue(cookies, CONSENT_COOKIE) ?? "").split(".")[2]);
  return at > 0 && parseConsent(cookies) === "granted" ? at : null;
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseVisitorId(cookies: string) {
  const value = cookieValue(cookies, VISITOR_COOKIE);
  return value && UUID.test(value) ? value : null;
}

function attributes(expires: Date) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  return `; Path=/; Expires=${expires.toUTCString()}; SameSite=Lax${secure}`;
}

export const readConsent = () => parseConsent(document.cookie);
export const readVisitorId = () => parseVisitorId(document.cookie);
export const readUnsentGrant = () => parseUnsentGrant(document.cookie);

/** `at` is when the choice was made, which its year runs from. A grant still `unsent` holds it. */
export function writeConsent(decision: "granted" | "rejected", at = Date.now(), unsent = false) {
  const expires = new Date(at + CONSENT_COOKIE_DAYS * 86_400_000);
  const value = `${decision}.${NOTICE_VERSION}${unsent ? `.${at}` : ""}`;
  document.cookie = `${CONSENT_COOKIE}=${value}${attributes(expires)}`;
}

export function writeVisitorId(id: string) {
  const expires = new Date();
  expires.setMonth(expires.getMonth() + VISITOR_COOKIE_MONTHS);
  document.cookie = `${VISITOR_COOKIE}=${id}${attributes(expires)}`;
}

export function clearVisitorId() {
  document.cookie = `${VISITOR_COOKIE}=${attributes(new Date(0))}`;
}
