"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  FooterLine,
  FooterLineAction,
  footerLinePress,
} from "@/components/shell/footer-line";
import type { PromptId } from "@/config/prompts";
import { trackEvent } from "@/utils/analytics-client";
import { useOffline } from "@/utils/connection";
import { closeLine, markSeen } from "@/utils/prompts";

const copy: Record<PromptId, { text: string; action: string }> = {
  streak: { text: "", action: "An account keeps it." },
  resume: { text: "Begun days ago, kept only here.", action: "Sign\u00a0up" },
  daily_email: { text: "Puzzles by email?", action: "Send me tomorrow's" },
  solves: { text: "Solves stay in this browser.", action: "Sign\u00a0up" },
  casebook: { text: "The Casebook and Desk keep solves, times and streaks. They need an account.", action: "Sign\u00a0up" },
  account_email: { text: "Puzzles by email each morning.", action: "Turn\u00a0on" },
};

/**
 * One quiet line with a link, or for the morning email without an account a button that opens its field. Showing it,
 * following it and closing it are counted and remembered here.
 */
export function PromptLine({
  id,
  streak,
  next,
  onDismiss,
  onAsk,
}: {
  id: PromptId;
  /** Days running on this device, said before the streak line's ask. */
  streak?: number;
  /** Where to come back to after signing up. */
  next?: string;
  onDismiss: () => void;
  onAsk?: () => void;
}) {
  useEffect(() => {
    markSeen(id);
    trackEvent({ kind: `prompt_${id}_shown` });
  }, [id]);
  // Nothing it leads to works offline. It keeps its room, so nothing moves, and comes back with the connection.
  if (useOffline()) return null;
  const { text, action } = copy[id];
  const follow = () => {
    trackEvent({ kind: `prompt_${id}_followed` });
    closeLine(id);
  };
  const href =
    id === "account_email"
      ? "/settings"
      : `/sign-up?from=${id}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  const content = (
    <>
      {id === "streak" && `${streak} days running. `}
      {text} <FooterLineAction>{action}</FooterLineAction>
    </>
  );
  return (
    <FooterLine
      testId={`prompt-${id}`}
      dismissLabel="Do not show this again"
      onDismiss={() => {
        closeLine(id);
        onDismiss();
      }}
    >
      {id === "daily_email" ? (
        <button
          type="button"
          onClick={() => {
            trackEvent({ kind: `prompt_${id}_followed` });
            onAsk?.();
          }}
          className={footerLinePress}
        >
          {content}
        </button>
      ) : (
        <Link href={href} prefetch={false} onClick={follow} className={`flex items-center ${footerLinePress}`}>
          <span>{content}</span>
        </Link>
      )}
    </FooterLine>
  );
}
