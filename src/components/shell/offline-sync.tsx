"use client";

import { useEffect } from "react";
import { isStandalone } from "@/utils/install-platform";
import { isOffline } from "@/utils/connection";
import { londonDate } from "@/utils/london-time";
import { askWorker, hasWorkerSupport, savesData } from "@/utils/worker-client";

const FETCHED_KEY = "ludwig:week-kept";

/** The installed app keeps this week's set without being asked, once a day. */
async function keepWeekToday() {
  const today = londonDate(new Date());
  try {
    if (localStorage.getItem(FETCHED_KEY) === today) return;
  } catch {
    return;
  }
  const { kept } = await askWorker({ type: "save-week" });
  if (kept.length > 0) localStorage.setItem(FETCHED_KEY, today);
}

/** Replaces copies an earlier build made and, in the installed app, fetches the week's set when the browser is idle. */
export function OfflineSync() {
  useEffect(() => {
    if (!hasWorkerSupport()) return;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      if (isOffline()) return;
      void askWorker({ type: "refresh" }).catch(() => {});
      if (!isStandalone() || savesData()) return;
      const run = () => void keepWeekToday().catch(() => {});
      // Safari has no `requestIdleCallback`.
      if ("requestIdleCallback" in window) window.requestIdleCallback(run);
      else idle = setTimeout(run, 3000);
    };
    sync();
    window.addEventListener("online", sync);
    return () => {
      clearTimeout(idle);
      window.removeEventListener("online", sync);
    };
  }, []);

  return null;
}
