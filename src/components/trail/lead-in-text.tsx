"use client";

import { useEffect, useState } from "react";
import { useTouch } from "@/puzzles/_shared/puzzle-keyboard";

/** A lead-in's text. On touch it is a button that folds to one line once play starts, and a tap unfolds it. A press on a link leaves it be: folding moves the header under the finger, and the link's click would miss. */
export function LeadInText({ children }: { children: string }) {
  const touch = useTouch();
  const [folded, setFolded] = useState(false);

  useEffect(() => {
    if (!touch || folded) return;
    const fold = (event: Event) => {
      if (
        event.target instanceof Element &&
        !event.target.closest("[data-trail-lead-in], a[href]")
      ) {
        setFolded(true);
      }
    };
    document.addEventListener("input", fold);
    document.addEventListener("pointerdown", fold);
    return () => {
      document.removeEventListener("input", fold);
      document.removeEventListener("pointerdown", fold);
    };
  }, [touch, folded]);

  if (!touch) return children;
  return (
    <button
      type="button"
      aria-expanded={!folded}
      onClick={() => setFolded((value) => !value)}
      className={`block w-full text-left ${folded ? "truncate" : ""}`}
    >
      {children}
    </button>
  );
}
