"use client";

import { useCallback, useState } from "react";
import { INSTALL_PROMPT, type PromptId } from "@/config/prompts";
import { claimInstallLine, installLineDate, installOffer } from "@/utils/install-store";
import { londonDate } from "@/utils/london-time";
import { readProgressSummary } from "@/utils/local-progress";
import { localStreak } from "@/utils/local-streak";
import { chooseLine, closeLine, readPromptState, solvedTriggers, type Line } from "@/utils/prompts";

type Solved = { puzzleId: string; signedIn: boolean; daily: boolean; wantsEmail: boolean };

/**
 * The one line a solved footer shows, chosen at the moment of the solve and never before it: a sign-up line, an email
 * hook or the install offer (T308). `streak` is this device's count for a signed-out daily, said even with no ask.
 */
export function useSolvedLine() {
  const [line, setLine] = useState<Line | null>(null);
  const [streak, setStreak] = useState(0);
  const [asking, setAsking] = useState(false);
  const [asked, setAsked] = useState(false);

  const choose = useCallback(({ puzzleId, signedIn, daily, wantsEmail }: Solved) => {
    const now = new Date();
    const progress = signedIn ? [] : readProgressSummary();
    const eligible: Line[] = solvedTriggers({ signedIn, daily, wantsEmail, puzzleId, progress, now });
    if (installOffer() && installLineDate() === undefined) eligible.push(INSTALL_PROMPT);
    const state = readPromptState();
    const chosen =
      state &&
      chooseLine({ eligible, state, today: londonDate(now), installLineDate: installLineDate() ?? undefined });
    setLine(chosen === INSTALL_PROMPT && !claimInstallLine() ? null : chosen);
    setStreak(daily && !signedIn ? localStreak(progress, now) : 0);
  }, []);

  const clear = useCallback(() => {
    setLine(null);
    setAsking(false);
  }, []);
  const sent = useCallback(() => {
    closeLine("daily_email" satisfies PromptId);
    setAsking(false);
    setAsked(true);
    setLine(null);
  }, []);

  return { line, streak, asking, asked, choose, clear, sent, ask: setAsking };
}
