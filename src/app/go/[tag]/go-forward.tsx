"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { trackLanding } from "@/utils/analytics-client";
import { safeRedirectPath } from "@/utils/safe-redirect-path";

const ANALYTICS_WAIT_MS = 1500;
const POLL_MS = 50;

/** Web Analytics' script sets `vai` once it has loaded and sent the queued page view. */
const analyticsLoaded = () => "vai" in window;

/** Sends the visitor on to `?to=` once this page's view is recorded, or after a short wait when it cannot be. */
export function GoForward({
  tag,
  awaitAnalytics,
}: {
  tag: string;
  awaitAnalytics: boolean;
}) {
  const router = useRouter();
  const target = safeRedirectPath(useSearchParams().get("to"));

  useEffect(() => {
    trackLanding({ kind: "landing", utmSource: tag, utmMedium: "go" });
  }, [tag]);

  useEffect(() => {
    const started = Date.now();
    const forward = () => router.replace(target);
    if (!awaitAnalytics || analyticsLoaded()) return forward();
    const poll = setInterval(() => {
      if (!analyticsLoaded() && Date.now() - started < ANALYTICS_WAIT_MS) return;
      clearInterval(poll);
      forward();
    }, POLL_MS);
    return () => clearInterval(poll);
  }, [awaitAnalytics, router, target]);

  return null;
}
