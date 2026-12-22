"use client";

import type { Rules } from "@/puzzles/rules";
import { cn } from "@/utils/cn";
import { rulesFoldScript } from "@/utils/rules-seen";
import { useHydrated } from "@/utils/use-hydrated";
import { RulesText } from "./rules-text";

/**
 * The type's rules above its board (SPEC §4.5): open on a player's first visit to the type, folded once they have
 * made a move on it. It never folds by itself mid-puzzle, which would move the board under a finger.
 */
export function HowToPlay({
  typeKey,
  rules,
  open,
  onOpenChange,
  className,
}: {
  typeKey: string;
  rules: Rules;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
}) {
  const hydrated = useHydrated();
  return (
    <div data-print-hide className={cn("text-sm panel:text-[0.8125rem] panel:leading-snug", className)}>
      <details
        data-how-to-play
        open={open}
        onToggle={(event) => onOpenChange(event.currentTarget.open)}
        suppressHydrationWarning
      >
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
