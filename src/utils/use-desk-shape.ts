"use client";

import { useSyncExternalStore } from "react";
import { DESK_SHAPE } from "@/config/desk-shape";

function subscribe(notify: () => void) {
  const query = window.matchMedia(DESK_SHAPE.portrait);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

const getSnapshot = () => (window.matchMedia(DESK_SHAPE.portrait).matches ? "portrait" : "landscape");

/** Which Desk hero the viewport's shape calls for, by the same query as the CSS; null until hydrated. */
export function useDeskShape() {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
