"use client";

import { useState, useSyncExternalStore } from "react";
import type { PromptId } from "@/config/prompts";
import { londonDate } from "@/utils/london-time";
import { installLineDate } from "@/utils/install-store";
import { chooseLine, readPromptState } from "@/utils/prompts";
import { useHydrated } from "@/utils/use-hydrated";
import { PromptLine } from "./prompt-line";

const neverChanges = () => () => {};

/**
 * A page's own line, outside a solve: the sign-in page's Casebook line and the Desk's email line. Its room is always
 * kept, so nothing moves when the browser decides.
 */
export function StandingLine({ id, next }: { id: Extract<PromptId, "casebook" | "account_email">; next?: string }) {
  const hydrated = useHydrated();
  const [closed, setClosed] = useState(false);
  // Read once: showing the line records it, which must not change the answer mid-visit.
  const [chosen] = useState(() => new Map<string, ReturnType<typeof chooseLine>>());
  const line = useSyncExternalStore(
    neverChanges,
    () => {
      if (!chosen.has(id)) {
        const state = readPromptState();
        chosen.set(
          id,
          state &&
            chooseLine({
              eligible: [id],
              state,
              today: londonDate(new Date()),
              installLineDate: installLineDate() ?? undefined,
            }),
        );
      }
      return chosen.get(id) ?? null;
    },
    () => null,
  );
  return (
    <div data-standing-line="" className="flex min-h-11 items-center">
      {hydrated && line === id && !closed && <PromptLine id={id} next={next} onDismiss={() => setClosed(true)} />}
    </div>
  );
}
