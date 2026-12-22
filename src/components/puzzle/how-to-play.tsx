"use client";

import { useState } from "react";
import type { Rules } from "@/puzzles/rules";
import { cn } from "@/utils/cn";
import { hasSeenRules, rulesFoldScript } from "@/utils/rules-seen";
import { useHydrated } from "@/utils/use-hydrated";
import { RulesText } from "./rules-text";

/**
 * The type's rules above its board (SPEC §4.5): open on a player's first visit to the type, folded once they have
 * made a move on it. It never folds by itself mid-puzzle, which would move the board under a finger.
 */
export function HowToPlay({
  typeKey,
  rules,
  className,
}: {
  typeKey: string;
  rules: Rules;
  className?: string;
}) {
  const [open] = useState(() => typeof window === "undefined" || !hasSeenRules(typeKey));
  const hydrated = useHydrated();
  return (
    <div data-print-hide className={cn("text-sm panel:text-[0.8125rem] panel:leading-snug", className)}>
      <details data-how-to-play open={open} suppressHydrationWarning>
        <summary className="flex min-h-8 cursor-pointer touch:min-h-6 list-none items-center gap-2 font-display font-bold tracking-[0.08em] uppercase select-none [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="panel-caret" />
          How to play
        </summary>
        <div className="pb-2">
          <RulesText rules={rules} />
        </div>
      </details>
      {!hydrated && <script dangerouslySetInnerHTML={{ __html: rulesFoldScript(typeKey) }} />}
    </div>
  );
}
