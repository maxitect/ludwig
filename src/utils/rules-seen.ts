const KEY = "ludwig:rules-seen";

const seen = () => (localStorage.getItem(KEY) ?? "").split(" ").filter(Boolean);

/** Whether the player has made a move on this type here, so its rules start folded. */
export function hasSeenRules(typeKey: string) {
  try {
    return seen().includes(typeKey);
  } catch {
    return false;
  }
}

export function markRulesSeen(typeKey: string) {
  try {
    if (!hasSeenRules(typeKey)) localStorage.setItem(KEY, [...seen(), typeKey].join(" "));
  } catch {
    // Blocked storage: the rules stay open.
  }
}

/** Runs before first paint, straight after the element it folds, so a returning player sees no shift. */
export const rulesFoldScript = (typeKey: string) =>
  `try{if((localStorage.getItem(${JSON.stringify(KEY)})||"").split(" ").includes(${JSON.stringify(typeKey)}))document.currentScript.previousElementSibling.open=false}catch(e){}`;
