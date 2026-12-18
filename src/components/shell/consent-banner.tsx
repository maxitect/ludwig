"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { COOKIES_PATH, PRIVACY_PATH } from "@/config/analytics";
import {
  acceptCookies,
  flushOnLeave,
  forgetMe,
  rejectCookies,
} from "@/utils/analytics-client";
import {
  consentChanged,
  consentSnapshot,
  setCookieSettingsOpen,
  subscribeConsent,
} from "@/utils/consent-store";

/** Shown on a first visit and whenever the footer's Cookie settings is pressed. Fixed to the viewport foot, so it never moves the page. */
export function ConsentBanner() {
  const snapshot = useSyncExternalStore(
    subscribeConsent,
    consentSnapshot,
    () => "server",
  );
  useEffect(flushOnLeave, []);
  if (snapshot === "server") return null;
  const [consent, visitor, settings] = snapshot.split("|");
  const asking = consent === "undecided";
  if (!asking && settings !== "open") return null;

  function choose(action: () => void) {
    action();
    setCookieSettingsOpen(false);
    consentChanged();
  }

  return (
    <aside
      aria-label="Cookies"
      data-testid="consent-banner"
      className="print:hidden fixed inset-x-0 bottom-0 z-50 flex flex-col gap-3 border-t-2 border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm sm:flex-row sm:items-center sm:gap-6 sm:px-8"
    >
      <p className="max-w-prose flex-1">
        {asking
          ? "May we set one cookie that connects the link or site you arrived by, the pages you visit and the puzzles you play, so we can see which ones are worth making? It is never shared, and the site works the same without it."
          : consent === "granted"
            ? "You have accepted the cookie that links your visit to the pages you visit and the puzzles you play. You can change that at any time."
            : "You have declined the cookie that links your visit to the pages you visit and the puzzles you play. You can change that at any time."}{" "}
        <Link href={PRIVACY_PATH} prefetch={false} className="underline underline-offset-4">
          Privacy
        </Link>{" "}
        and{" "}
        <Link href={COOKIES_PATH} prefetch={false} className="underline underline-offset-4">
          Cookies
        </Link>
      </p>
      <div className="flex flex-wrap gap-3">
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => choose(acceptCookies)}>
            Accept
          </Button>
          <Button variant="secondary" onClick={() => choose(rejectCookies)}>
            Reject
          </Button>
        </div>
        {!asking && (
          <>
            {visitor === "vid" && (
              <Button variant="secondary" onClick={() => choose(forgetMe)}>
                Forget me
              </Button>
            )}
            <Button variant="ghost" onClick={() => setCookieSettingsOpen(false)}>
              Close
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}
