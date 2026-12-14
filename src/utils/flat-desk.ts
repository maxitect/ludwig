export const FLAT_DESK_KEY = "flat-desk";
export const FLAT_DESK_ATTRIBUTE = "data-flat-desk";

/** Runs in <head> before first paint: the cookie mirrors the signed-in account's flat_desk setting. */
export const flatDeskInitScript = `(function(){try{if(/(?:^|; )${FLAT_DESK_KEY}=1(?:;|$)/.test(document.cookie))document.documentElement.setAttribute("${FLAT_DESK_ATTRIBUTE}","")}catch(e){}})()`;

export function applyFlatDesk(flatDesk: boolean) {
  const root = document.documentElement;
  if (flatDesk) root.setAttribute(FLAT_DESK_ATTRIBUTE, "");
  else root.removeAttribute(FLAT_DESK_ATTRIBUTE);
  document.cookie = `${FLAT_DESK_KEY}=${flatDesk ? 1 : ""}; path=/; max-age=${flatDesk ? 31536000 : 0}; SameSite=Lax`;
}
