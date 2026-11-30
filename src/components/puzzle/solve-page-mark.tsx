"use client";

import { useLayoutEffect, useRef } from "react";

/** Marks a solve page for the shell from first paint, so the header and footer are hidden on touch before the solver streams in. Next keeps a page it has left in the DOM, hidden, so the mark comes off while the page is away. */
export function SolvePageMark() {
  const mark = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const span = mark.current;
    span?.setAttribute("data-solve-page", "");
    return () => span?.removeAttribute("data-solve-page");
  }, []);
  return <span ref={mark} data-solve-page hidden />;
}
