"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { markCaseOpen } from "@/utils/case-file-open";
import { COVER, CoverBoard } from "./cover";
import { untie, UntyingTies } from "./untying-ties";
import "./case-file.css";

function Tab({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`cf-tab ${className}`}>
      <svg className="absolute inset-0 size-full" viewBox="0 0 200 30" preserveAspectRatio="none">
        <path d="M0 31 L14 1 H186 L200 31" className="fill-paper-shade stroke-ink" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="relative flex h-full items-center justify-center pt-0.5 font-display text-xs font-semibold tracking-[0.12em] uppercase">
        Room 12
      </span>
    </span>
  );
}

/**
 * The case file: the inside of the cover (`inside`) and the back board (`back`) as a spread, under a tied cover.
 * Pressing the cover unties the cord (`untie`), then swings the cover open (`data-case-open`, set when the untie
 * frees it). The contents are always in the page and in the accessibility tree; focus landing in them opens the
 * file at once, so the cover never stands between a keyboard user and the steps.
 */
export function CaseFileFolder({ inside, back }: { inside: ReactNode; back: ReactNode }) {
  const tagId = useId();
  const insideRef = useRef<HTMLDivElement>(null);
  const tiesRef = useRef<SVGGElement>(null);
  const stopUntie = useRef<(() => void) | null>(null);
  const [untying, setUntying] = useState(false);
  useEffect(() => () => stopUntie.current?.(), []);
  const open = () => {
    markCaseOpen();
    insideRef.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  };
  const press = () => {
    if (stopUntie.current) return;
    if (!tiesRef.current) return open();
    setUntying(true);
    stopUntie.current = untie(tiesRef.current, open);
  };
  return (
    <div data-testid="case-folder">
      <div className="case-file cf-stage">
        <button type="button" className="cf-cover" aria-label="Open the case file" onClick={press}>
          <span className="cf-face cf-front">
            <svg aria-hidden="true" viewBox={`0 0 ${COVER.width} ${COVER.height}`} className="overflow-hidden">
              <CoverBoard />
              <g ref={tiesRef}>
                <UntyingTies tagId={tagId} />
              </g>
            </svg>
          </span>
          <span aria-hidden="true" className="cf-face cf-rear" />
        </button>
        <div className="cf-spread" onFocus={markCaseOpen}>
          <div ref={insideRef} className="cf-board cf-inside">
            <Tab className="lg:hidden" />
            {inside}
          </div>
          <div className="cf-board cf-back">
            <Tab className="max-lg:hidden" />
            {back}
          </div>
        </div>
      </div>
      {/* The hint goes with the press, so the page below settles while the shift still counts as the player's own. */}
      {!untying && (
        <p className="cf-hint mt-6 text-center font-display text-foreground text-sm font-semibold tracking-[0.08em] uppercase">
          Press the file to untie it
        </p>
      )}
    </div>
  );
}
