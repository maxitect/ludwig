"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { useStageRouteOf } from "./book-stage-context";

/** The book's page hashes (`#activity`, `#recent-2`, …) and the plain page's section each lands on. */
const SECTION_OF: Record<string, string> = {
  tiles: "tiles",
  charts: "charts",
  activity: "charts",
  strongest: "charts",
  types: "charts",
  speed: "charts",
  categories: "categories",
  recent: "recent",
};

/**
 * The plain Casebook's place: on `/casebook` only, and hidden where the book shows (`book:`). The ids belong to the
 * book's pages, so a page's hash scrolls the plain page to its section here instead.
 */
export function FlatStage({ children }: { children: ReactNode }) {
  const casebook = useStageRouteOf() === "casebook";
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!casebook) return;
    const land = () => {
      const section = SECTION_OF[location.hash.slice(1).replace(/-\d+$/, "")];
      if (section) ref.current?.querySelector(`[data-section="${section}"]`)?.scrollIntoView();
    };
    land();
    window.addEventListener("hashchange", land);
    return () => window.removeEventListener("hashchange", land);
  }, [casebook]);

  return casebook ? (
    <div ref={ref} className="book:hidden">
      {children}
    </div>
  ) : null;
}
