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

export function writeConsent(decision: "granted" | "rejected") {
  const expires = new Date(Date.now() + CONSENT_COOKIE_DAYS * 86_400_000);
  document.cookie = `${CONSENT_COOKIE}=${decision}.${NOTICE_VERSION}${attributes(expires)}`;
}

export function writeVisitorId(id: string) {
  const expires = new Date();
  expires.setMonth(expires.getMonth() + VISITOR_COOKIE_MONTHS);
  document.cookie = `${VISITOR_COOKIE}=${id}${attributes(expires)}`;
}

export function clearVisitorId() {
  document.cookie = `${VISITOR_COOKIE}=${attributes(new Date(0))}`;
}
