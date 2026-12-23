"use client";

import { useEffect } from "react";
import { mergeLocalProgress } from "@/lib/actions/merge";
import { clearProgress, readAllProgress, recordTakenOver } from "@/utils/local-progress";

/** Moves progress kept on the device into the account once a session exists, then clears it from the store. Its validation code loads only when a saved entry exists. */
export function LocalProgressMerge() {
  useEffect(() => {
    async function merge() {
      const entries = await readAllProgress();
      if (entries.length === 0) return;
      const { MAX_MERGE_ENTRIES } = await import("@/lib/forms/local-progress");
      for (let i = 0; i < entries.length; i += MAX_MERGE_ENTRIES) {
        const batch = entries.slice(i, i + MAX_MERGE_ENTRIES);
        const result = await mergeLocalProgress(batch);
        if (!result.ok) return;
        for (const { puzzleId, state } of batch) {
          const taken = result.taken.find((entry) => entry.puzzleId === puzzleId);
          if (taken) recordTakenOver(puzzleId, { base: taken.base, savedAt: taken.savedAt, state });
        }
        for (const { puzzleId } of batch) clearProgress(puzzleId);
      }
    }
    merge().catch(() => undefined);
  }, []);

  return null;
}
