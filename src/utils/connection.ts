"use client";

import { useSyncExternalStore } from "react";

export const OFFLINE_CHECK = "Offline. Your answer is checked when you reconnect.";
export const OFFLINE_ACTION = "Offline. This needs a connection.";
export const SAVED_COPY =
  "Offline copy. If you are signed in, any earlier progress is safe on your account, and work here will not replace it.";

/** Whether this document came from the worker's saved copy, answered once: a later client navigation is not one. */
export function claimSavedCopy() {
  const { dataset } = document.documentElement;
  const saved = "savedCopy" in dataset;
  delete dataset.savedCopy;
  return saved;
}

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
