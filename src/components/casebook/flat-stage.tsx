"use client";

import type { ReactNode } from "react";
import { useStageRouteOf } from "./book-stage-context";

/** The plain Casebook's place: on `/casebook` only, and hidden where the book shows (`book:`). */
export function FlatStage({ children }: { children: ReactNode }) {
  return useStageRouteOf() === "casebook" ? <div className="book:hidden">{children}</div> : null;
}
