"use client";

import { useSyncExternalStore } from "react";
import { FLAT_DESK_ATTRIBUTE } from "./flat-desk";

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: [FLAT_DESK_ATTRIBUTE] });
  return () => observer.disconnect();
}

const getSnapshot = () => document.documentElement.hasAttribute(FLAT_DESK_ATTRIBUTE);

/** True when the account's flat_desk setting is on: the Desk and the Casebook show their plain pages, not the scene. */
export function useFlatDesk() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
