"use client";

import { useEffect } from "react";
import { useOffline } from "@/utils/connection";
import { SAVED_CACHE } from "@/utils/offline-cache";

const MARK = "data-saved-offline";

/** Offline, marks the links to puzzles that will still open (`globals.css` words the mark). */
export function SavedMarks() {
  const offline = useOffline();

  useEffect(() => {
    if (!offline || !("caches" in window)) return;
    let observer: MutationObserver | undefined;
    let current = true;
    caches
      .open(SAVED_CACHE)
      .then((cache) => cache.keys())
      .then((requests) => {
        if (!current) return;
        const saved = new Set(requests.map(({ url }) => new URL(url).pathname));
        const mark = () => {
          for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="/puzzles/"]')) {
            if (saved.has(link.pathname) && !link.closest("[data-saved-list]")) link.setAttribute(MARK, "");
          }
        };
        mark();
        observer = new MutationObserver(mark);
        observer.observe(document.body, { childList: true, subtree: true });
      })
      .catch(() => {});
    return () => {
      current = false;
      observer?.disconnect();
      for (const link of document.querySelectorAll(`[${MARK}]`)) link.removeAttribute(MARK);
    };
  }, [offline]);

  return null;
}
