"use client";

import { useEffect } from "react";
import { landingFromSearch, trackLanding } from "@/utils/analytics-client";

/** Records a visit that arrived with `utm_*` parameters. The query is read in the browser, so no page becomes dynamic. */
export function LandingTracker() {
  useEffect(() => {
    const landing = landingFromSearch(location.search);
    if (landing) trackLanding(landing);
  }, []);
  return null;
}
