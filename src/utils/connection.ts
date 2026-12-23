"use client";

import { useSyncExternalStore } from "react";

export const OFFLINE_CHECK = "Offline. Your answer is checked when you reconnect.";
export const OFFLINE_ACTION = "Offline. This needs a connection.";

/** `false` does not mean the server can be reached, so a failed request counts as offline too. */
export const isOffline = () => navigator.onLine === false;

/** A Server Action that never reached the server rejects with the fetch's `TypeError`. */
export const isNetworkError = (error: unknown) => error instanceof TypeError;

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** False on the server and during hydration. */
export function useOffline() {
  return useSyncExternalStore(subscribe, isOffline, () => false);
}
