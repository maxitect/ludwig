"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { noteRoute } from "@/utils/launch-origin";

/** Remembers the page a puzzle is opened from, so the solve page's back link can return to it. */
export function LaunchOriginTracker() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    noteRoute(pathname, first.current);
    first.current = false;
  }, [pathname]);
  return null;
}
