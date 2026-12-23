import { readConsent, readVisitorId } from "./consent";

const listeners = new Set<() => void>();
let settingsOpen = false;

function emit() {
  listeners.forEach((listener) => listener());
}

/** Also hears the page come back into view: the choice may have been made in another tab. */
export function subscribeConsent(listener: () => void) {
  listeners.add(listener);
  document.addEventListener("visibilitychange", listener);
  return () => {
    listeners.delete(listener);
    document.removeEventListener("visibilitychange", listener);
  };
}

export function setCookieSettingsOpen(open: boolean) {
  settingsOpen = open;
  emit();
}

/** Tells the banner the cookies changed. */
export const consentChanged = emit;

/** A string, so `useSyncExternalStore` can compare it: the choice, whether a visitor cookie is held, and whether settings are open. */
export function consentSnapshot() {
  return `${readConsent()}|${readVisitorId() ? "vid" : "-"}|${settingsOpen ? "open" : "-"}`;
}
