export const CASE_OPEN_KEY = "ludwig:snowed-in-open";
export const CASE_OPEN_ATTRIBUTE = "data-case-open";

/** Runs in <head> before first paint: a player who opened the Snowed-In case file earlier in this sitting finds it open, with no cord to untie and nothing moving. */
export const caseOpenInitScript = `(function(){try{if(sessionStorage.getItem("${CASE_OPEN_KEY}"))document.documentElement.setAttribute("${CASE_OPEN_ATTRIBUTE}","")}catch(e){}})()`;

export function markCaseOpen() {
  document.documentElement.setAttribute(CASE_OPEN_ATTRIBUTE, "");
  try {
    sessionStorage.setItem(CASE_OPEN_KEY, "1");
  } catch {}
}
