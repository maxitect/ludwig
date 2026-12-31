"use client";

import { useSyncExternalStore } from "react";
import { longDay } from "@/components/casebook/chart-model";
import { notCountedSince, setBrowserCounted, subscribeCounted } from "@/utils/analytics-client";
import { londonDate } from "@/utils/london-time";

/** The owner's switch for this browser, turned on once in each browser they use. */
export function CountBrowser() {
  // Undefined on the server and during hydration, when the browser has not been read.
  const since = useSyncExternalStore(subscribeCounted, notCountedSince, () => undefined);
  return (
    <section className="flex flex-col gap-1 border-2 border-border bg-card p-4">
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={!!since}
          disabled={since === undefined}
          onChange={(event) => setBrowserCounted(!event.target.checked)}
          aria-describedby="count-browser-status"
          className="size-5 shrink-0 accent-foreground"
        />
        Don&apos;t count this browser
      </label>
      <p id="count-browser-status" role="status" className="text-sm font-semibold">
        {since === undefined
          ? "Reading this browser's setting."
          : since
            ? `This browser is not counted: no page views and no play, journey, install or prompt events have been sent from it since ${longDay(londonDate(new Date(since)))}. What was counted before stays.`
            : "This browser is counted. Turn this on once in each browser you use."}
      </p>
    </section>
  );
}
