"use client";

import { useEffect } from "react";
import { askWorker, hasWorkerSupport } from "@/utils/worker-client";

/** Asks the worker to keep the puzzle being looked at. A client navigation makes no request the worker could see. */
export function SavePuzzle({ path }: { path: string }) {
  useEffect(() => {
    if (hasWorkerSupport()) void askWorker({ type: "save", paths: [path] }).catch(() => {});
  }, [path]);
  return null;
}
