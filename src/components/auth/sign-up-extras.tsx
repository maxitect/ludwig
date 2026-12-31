"use client";

import { eventsCounted } from "@/utils/analytics-client";
import { useHydrated } from "@/utils/use-hydrated";

/** The morning email's box, and whether this page's events are counted. */
export function SignUpExtras({ defaultChecked }: { defaultChecked: boolean }) {
  const hydrated = useHydrated();
  return (
    <div className="flex flex-col gap-1">
      {hydrated && eventsCounted() && <input type="hidden" name="counted" value="on" />}
      <label className="flex min-h-11 items-center gap-3">
        <input
          name="notifyDigest"
          type="checkbox"
          defaultChecked={defaultChecked}
          aria-describedby="notifyDigest-note"
          className="size-5 shrink-0 accent-foreground"
        />
        <span>Email me the day&apos;s puzzles each morning</span>
      </label>
      <p id="notifyDigest-note" className="pl-8 text-sm">
        It starts once your address is verified. Turn it off in Settings or from any of the emails.
      </p>
    </div>
  );
}
