"use client";

import type { ReactNode } from "react";
import { useStageRouteOf } from "./book-stage-context";

/**
 * The stage's `main`, marked with the route (`data-stage`), so the Desk's and the Casebook's server-rendered parts can
 * show or hide by CSS (`group-data-[stage=casebook]/stage:`). Where the stage holds the landing (a stale session), the
 * frame steps aside (`display: contents`) and the landing is its own page.
 */
export function StageFrame({ children }: { children: ReactNode }) {
  const route = useStageRouteOf();
  return (
    <main
      data-stage={route}
      className="group/stage relative mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-12 sm:px-8 has-[>.title-sequence]:contents [@media(scripting:enabled)]:[&>[data-stage-pending]~*]:hidden"
    >
      {children}
    </main>
  );
}
