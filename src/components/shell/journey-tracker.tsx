"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";
import { trackPage } from "@/utils/analytics-client";

function PageTracker() {
  const pathname = usePathname();
  useEffect(() => trackPage(pathname), [pathname]);
  return null;
}

/** Notes each page of the visit for a visitor who accepted the cookie; the client sends them in one request when the page is left. */
export function JourneyTracker() {
  return (
    <Suspense fallback={null}>
      <PageTracker />
    </Suspense>
  );
}
