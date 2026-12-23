import {
  INSTALL_PROMPT,
  PROMPTS,
  PROMPTS_STORAGE_KEY,
  RESUMED_AFTER_DAYS,
  SOLVES_BEFORE_PROMPT,
  STREAK_BEFORE_PROMPT,
  type PromptId,
} from "@/config/prompts";
import { localStreak } from "./local-streak";
import { addDays, londonDate } from "./london-time";

export type Line = PromptId | typeof INSTALL_PROMPT;

/** What this browser has been shown (the London day each line first appeared) and what it has closed for good. */
export type PromptState = { seen: Partial<Record<Line, string>>; closed: Line[] };

export const NO_PROMPTS: PromptState = { seen: {}, closed: [] };

const byPriority = (lines: Line[]) => {
  const order: Line[] = [...PROMPTS.map(({ id }) => id), INSTALL_PROMPT];
  return [...lines].sort((a, b) => order.indexOf(a) - order.indexOf(b));
};

/**
 * The one line a page may show, of those whose trigger has been met. A closed line never returns, and at most one line
 * not seen before appears in a London day, the install offer's among them; past that, a line already seen may return.
 */
export function chooseLine({
  eligible,
  state,
  today,
  installLineDate,
}: {
  eligible: Line[];
  state: PromptState;
  today: string;
  installLineDate?: string;
}): Line | null {
  const open = byPriority(eligible).filter((line) => !state.closed.includes(line));
  const newToday = installLineDate === today || Object.values(state.seen).includes(today);
  const fresh = newToday ? undefined : open.find((line) => !state.seen[line]);
  return fresh ?? open.find((line) => state.seen[line]) ?? null;
}

type Progress = { puzzleId: string; startedAt: number; completedAt?: number };

/** The sign-up lines and the email hooks whose trigger a solved puzzle meets. */
export function solvedTriggers({
  signedIn,
  daily,
  wantsEmail,
  puzzleId,
  progress,
  now,
}: {
  signedIn: boolean;
  daily: boolean;
  /** A signed-in player who has not turned the morning email on. */
  wantsEmail: boolean;
  puzzleId: string;
  progress: Progress[];
  now: Date;
}): PromptId[] {
  if (signedIn) return daily && wantsEmail ? ["account_email"] : [];
  const resumedBefore = addDays(londonDate(now), -RESUMED_AFTER_DAYS);
  const begun = progress.find((entry) => entry.puzzleId === puzzleId)?.startedAt;
  const triggers: [PromptId, boolean][] = [
    ["streak", daily && localStreak(progress, now) >= STREAK_BEFORE_PROMPT],
    ["resume", begun !== undefined && londonDate(new Date(begun)) <= resumedBefore],
    ["daily_email", daily],
    ["solves", progress.filter((entry) => entry.completedAt !== undefined).length >= SOLVES_BEFORE_PROMPT],
  ];
  return triggers.flatMap(([id, met]) => (met ? [id] : []));
}

/**
 * Null where storage cannot be read or, being full or refused, written: with nothing to remember a "no", nothing is
 * asked. The write puts back what was there.
 */
export function readPromptState(): PromptState | null {
  try {
    const raw = localStorage.getItem(PROMPTS_STORAGE_KEY);
    localStorage.setItem(PROMPTS_STORAGE_KEY, raw ?? JSON.stringify(NO_PROMPTS));
    if (raw === null) localStorage.removeItem(PROMPTS_STORAGE_KEY);
    const stored = JSON.parse(raw ?? "null") as Partial<PromptState> | null;
    return stored?.seen && Array.isArray(stored.closed) ? { seen: stored.seen, closed: stored.closed } : NO_PROMPTS;
  } catch {
    return null;
  }
}

function write(state: PromptState) {
  try {
    localStorage.setItem(PROMPTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // no storage: nothing was offered in the first place
  }
}

export function markSeen(line: Line, now = new Date()) {
  const state = readPromptState();
  if (!state || state.seen[line]) return;
  write({ ...state, seen: { ...state.seen, [line]: londonDate(now) } });
}

export function closeLine(line: Line) {
  const state = readPromptState();
  if (!state || state.closed.includes(line)) return;
  write({ ...state, closed: [...state.closed, line] });
}
