import { readConsent, readVisitorId } from "./consent";

const listeners = new Set<() => void>();
let settingsOpen = false;

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeConsent(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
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
