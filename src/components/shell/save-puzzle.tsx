"use client";

import { useEffect } from "react";
import { askWorker, hasWorkerSupport } from "@/utils/worker-client";

/** Asks the worker to keep the puzzle being looked at. A client navigation makes no request the worker could see. */
export function SavePuzzle({ path, daily }: { path: string; daily?: boolean }) {
  useEffect(() => {
    if (hasWorkerSupport()) void askWorker({ type: "save", paths: [path], daily }).catch(() => {});
  }, [path, daily]);
  return null;
}
