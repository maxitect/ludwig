export const FLAT_DESK_KEY = "flat-desk";
export const DEVICE_TIER_KEY = "device-tier";
export const FLAT_DESK_ATTRIBUTE = "data-flat-desk";

export type DeviceTier = "weak" | "capable";

/**
 * Runs in <head> before first paint. The `flat-desk` cookie mirrors the signed-in account's choice (1 plain, 0 the 3D
 * view; none when it never chose), and `device-tier` the browser's verdict (T290): with no choice, a weak device is plain.
 */
export const flatDeskInitScript = `(function(){try{var c=document.cookie,r=document.documentElement,m=c.match(/(?:^|; )${FLAT_DESK_KEY}=([01])(?:;|$)/),w=/(?:^|; )${DEVICE_TIER_KEY}=weak(?:;|$)/.test(c);if(m?m[1]==="1":w)r.setAttribute("${FLAT_DESK_ATTRIBUTE}","")}catch(e){}})()`;

function cookie(key: string) {
  return document.cookie.match(new RegExp(`(?:^|; )${key}=([^;]*)`))?.[1] ?? null;
}

/** What the player chose, or null when they never have. */
export function flatDeskChoice() {
  const value = cookie(FLAT_DESK_KEY);
  return value === null || value === "" ? null : value === "1";
}

export function deviceTierVerdict() {
  const value = cookie(DEVICE_TIER_KEY);
  return value === "weak" || value === "capable" ? value : null;
}

/** The plain view shows when the player chose it, or never chose and this device is weak. */
function reflect() {
  const choice = flatDeskChoice();
  const flat = choice ?? deviceTierVerdict() === "weak";
  const root = document.documentElement;
  if (flat) root.setAttribute(FLAT_DESK_ATTRIBUTE, "");
  else root.removeAttribute(FLAT_DESK_ATTRIBUTE);
}

/** Applies the account's choice (null: never chosen) at once, to the cookie and the root attribute. */
export function applyFlatDesk(flatDesk: boolean | null) {
  document.cookie = `${FLAT_DESK_KEY}=${flatDesk === null ? "" : flatDesk ? 1 : 0}; path=/; max-age=${flatDesk === null ? 0 : 31536000}; SameSite=Lax`;
  reflect();
}

export function applyDeviceTier(tier: DeviceTier) {
  document.cookie = `${DEVICE_TIER_KEY}=${tier}; path=/; max-age=31536000; SameSite=Lax`;
  reflect();
}
