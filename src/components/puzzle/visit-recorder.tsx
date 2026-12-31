"use client";

import { useEffect } from "react";
import { visitType } from "@/lib/actions/favourites";

/** Records the visit after hydration, so a prefetch or a cached render never writes. */
export function VisitRecorder({ typeKey }: { typeKey: string }) {
  useEffect(() => {
    // The server reports its own failure, and nothing on the page depends on the visit.
    visitType(typeKey).catch(() => {});
  }, [typeKey]);
  return null;
}
