"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { isOffline } from "@/utils/connection";
import { isStandalone } from "@/utils/install-platform";
import { readSavedPuzzles } from "@/utils/saved-puzzles";
import { askWorker, hasWorkerSupport, savesData } from "@/utils/worker-client";

const never = () => () => {};

/** A browser tab keeps this week's set only when asked; the installed app keeps it unasked. */
export function KeepWeek() {
  const offered = useSyncExternalStore(never, () => hasWorkerSupport() && !isStandalone(), () => false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");

  async function keep() {
    if (isOffline()) return setSaid("You are offline, so nothing could be fetched.");
    if (savesData()) return setSaid("Your data saver is on, or the connection is slow, so nothing was fetched.");
    setBusy(true);
    setSaid("Fetching this week’s puzzles…");
    try {
      const { kept } = await askWorker({ type: "save-week" });
      const titles = (await readSavedPuzzles())
        .filter(({ path }) => kept.includes(path))
        .map(({ title }) => title);
      setSaid(
        titles.length > 0
          ? `Kept ${titles.length} for offline: ${titles.join(", ")}.`
          : "Nothing could be kept. Try again.",
      );
    } catch {
      setSaid("Nothing could be kept. Reload the page and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!offered) return null;
  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="secondary" className="h-auto min-h-11 py-2 whitespace-normal" onClick={keep} disabled={busy}>
        Keep this week&apos;s puzzles for offline
      </Button>
      <p role="status" className="text-sm">
        {said}
      </p>
    </div>
  );
}
