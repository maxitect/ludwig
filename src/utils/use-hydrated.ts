"use client";

import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};

/** False on the server and during hydration, true once React has hydrated the calling component. */
export function useHydrated() {
  return useSyncExternalStore(neverChanges, () => true, () => false);
}
