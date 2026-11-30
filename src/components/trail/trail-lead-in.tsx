"use client";

import { useEffect, useState } from "react";
import { LEAD_INS } from "@/config/trail";
import { useTouch } from "@/puzzles/_shared/puzzle-keyboard";

/** The lead-in of a trail step, by puzzle slug; renders nothing for any other puzzle. Identical for every visitor, so it adds no cache variant. On touch it folds to one line once play starts, and a tap unfolds it. */
export function TrailLeadIn({ slug }: { slug: string }) {
  const leadIn = LEAD_INS[slug];
  const touch = useTouch();
  const [folded, setFolded] = useState(false);

  useEffect(() => {
    if (!touch || folded) return;
    const fold = (event: Event) => {
      if (
        event.target instanceof Element &&
        !event.target.closest("[data-trail-lead-in]")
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

  if (!leadIn) return null;
  return (
    <p
      data-trail-lead-in
      className="m-0 max-w-2xl border-l-2 border-current pl-3 text-sm desk:-mb-5 desk:h-10 desk:max-w-none touch:mt-[max(0.5rem,env(safe-area-inset-top))] touch:mr-[max(0.5rem,env(safe-area-inset-right))] touch:mb-2 touch:ml-[max(0.5rem,env(safe-area-inset-left))] touch:pl-2 touch:shrink-0"
    >
      {touch ? (
        <button
          type="button"
          aria-expanded={!folded}
          onClick={() => setFolded((value) => !value)}
          className={`block w-full text-left ${folded ? "truncate" : ""}`}
        >
          {leadIn}
        </button>
      ) : (
        leadIn
      )}
    </p>
  );
}
