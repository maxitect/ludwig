"use client";

import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { flushSync } from "react-dom";
import {
  type ComponentType,
  type CSSProperties,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { BulletHole, Credit } from "@/components/brand";
import { RatingButtons } from "@/components/feedback/rating-buttons";
import { BackLink } from "@/components/shell/back-link";
import { DailyEmailForm } from "@/components/prompts/daily-email-form";
import { PromptLine } from "@/components/prompts/prompt-line";
import { useSolvedLine } from "@/components/prompts/use-solved-line";
import { FooterLine, FooterLineAction, footerLinePress } from "@/components/shell/footer-line";
import { InstallLine } from "@/components/shell/install-offer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  boardOnlySolveTypes,
  narrowPanelSolveTypes,
  panelSolveTypes,
  rulesInPanelTypes,
  solveSlotReserve,
  stageSolveTypes,
  wideSolveTypes,
} from "@/config/solve-layout";
import { PRINTABLE_TYPES } from "@/config/printable";
import { STREAK_BEFORE_PROMPT } from "@/config/prompts";
import { WHOLE_STORY_PATH } from "@/config/reverse-chess";
import { PrintHeader } from "./print-header";
import { HowToPlay } from "./how-to-play";
import { CopyBoundary } from "./copy-boundary";
import { SITE_HOST } from "@/config/site";
import { ANY_KIND, anotherPuzzleLink } from "@/config/quick-play";
import { cn } from "@/utils/cn";
import { markCaseOpen } from "@/utils/case-file-open";
import { useInstallOffer } from "@/utils/install-store";
import {
  backTarget,
  CASE_FILE_PATH,
  readLaunchOrigin,
  subscribeLaunchOrigin,
} from "@/utils/launch-origin";
import { readQuickPlayKind } from "@/utils/quick-play-session";
import {
  checkAnswer,
  clearState,
  revealCell,
  revealEpilogue,
  saveState,
} from "@/lib/actions/puzzles";
import {
  useDeviceKeyboard,
  useKeyboardInset,
  usePadOff,
  useTouch,
} from "@/puzzles/_shared/puzzle-keyboard";
import { SolveSlotProvider } from "@/puzzles/_shared/solve-slot";
import { useWholeRows } from "@/puzzles/_shared/use-whole-rows";
import type { WrongPart } from "@/puzzles/registry";
import type { RungProblem } from "@/puzzles/word-ladder/schema";
import { rulesFor } from "@/puzzles/rules";
import { getSolver, ownsCheckButton, ownsSlotControls, ownsTouchControls } from "@/puzzles/solvers";
import type { SolverProps } from "@/puzzles/solver-types";
import { formatDuration } from "@/utils/format-duration";
import { trackEvent } from "@/utils/analytics-client";
import { createPlayTracker } from "@/utils/play-tracker";
import { useHydrated } from "@/utils/use-hydrated";
import { hasSeenRules, markRulesSeen } from "@/utils/rules-seen";
import {
  checkProgress,
  clearProgress,
  completeProgress,
  MAX_SENT_SAVES,
  peekProgress,
  readTakenOver,
  writePendingTaps,
  writeProgress,
} from "@/utils/local-progress";
import { OUTAGE_ACTION, OUTAGE_CHECK, OUTAGE_SAVE } from "@/config/outage";
import { isOutage } from "@/utils/outage";
import { claimSavedCopy, isNetworkError, isOffline, OFFLINE_ACTION, OFFLINE_CHECK, SAVED_COPY } from "@/utils/connection";
import { sameState } from "@/utils/same-state";
import { Deferred } from "@/components/after-hydration";
import { PuzzleMenuButton } from "./puzzle-menu-button";
import { ShareResult } from "./share-button";
import { usePuzzleTimer } from "./use-puzzle-timer";

const SAVE_DEBOUNCE_MS = 800;
/** A Check that could not be sent is tried again this often: the browser may call itself online throughout. */
const RETRY_CHECK_MS = 30_000;

const loadPuzzleMenu = () =>
  import("./puzzle-menu").then((module) => module.PuzzleMenu);

const ReportDialog = dynamic(() =>
  import("@/components/feedback/report-dialog").then((m) => m.ReportDialog),
);

const noop = () => {};
const subscribeNothing = () => noop;

/**
 * Folded, "How to play" ends the Check row, costing the panel no height; an 18rem panel has no width for that there,
 * so it heads the panel. Open, the rules fill a column left of the board, or head the panel for `rulesInPanelTypes`.
 */
const panelRulesClass = (narrow: boolean, inPanel: boolean) =>
  cn(
    "panel:col-start-2 panel:min-w-0",
    narrow ? "panel:row-start-2" : "panel:row-start-6 panel:z-10 panel:self-center panel:justify-self-end",
    inPanel
      ? "panel:has-[details[open]]:row-start-2 panel:has-[details[open]]:justify-self-stretch"
      : [
          "panel:has-[details[open]]:absolute panel:has-[details[open]]:col-start-1 panel:has-[details[open]]:row-start-2 panel:has-[details[open]]:row-end-[-1] panel:has-[details[open]]:inset-y-0",
          "panel:has-[details[open]]:self-stretch panel:has-[details[open]]:justify-self-stretch",
          "panel:has-[details[open]]:left-[calc(-1*var(--rules-w)-1.5rem)] panel:has-[details[open]]:w-(--rules-w) panel:has-[details[open]]:panel-scroll panel:has-[details[open]]:border-b-0",
        ],
  );

/** The two-up types keep their height on a wide screen: the rules sit at the end of the solver's own first line. */
const wideRulesClass = "lg:absolute lg:-top-4 lg:right-0 lg:touch:static";

const reportLinkClass =
  "cursor-pointer text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";

const SolvedStamp = dynamic(() =>
  import("@/components/brand/solved-stamp").then((m) => m.SolvedStamp),
);

type ReadAnswer = Parameters<SolverProps["registerCheck"]>[0];

/** The notice for a request that failed, where it has one of its own. */
const failedRequest = (error: unknown) =>
  isNetworkError(error) ? ("offline-action" as const) : isOutage(error) ? ("service-action" as const) : null;

type Notice = "wrong" | "incomplete" | "cell-sign-in" | "error" | "not-saved" | "moved-on" | "service-check" | "service-save" | "service-action" | "offline" | "offline-action" | "offline-copy";

const noticeText: Record<Exclude<Notice, "cell-sign-in">, string> = {
  wrong: "Not quite. Keep going.",
  incomplete: "Finish the puzzle before checking it.",
  error: "The check could not be completed. Try again.",
  "not-saved": "Your progress could not be saved.",
  "moved-on": "You carried on with this puzzle elsewhere. Reload to see it.",
  "service-check": OUTAGE_CHECK,
  "service-save": OUTAGE_SAVE,
  "service-action": OUTAGE_ACTION,
  offline: OFFLINE_CHECK,
  "offline-action": OFFLINE_ACTION,
  "offline-copy": SAVED_COPY,
};

type SolveChromeProps = {
  puzzleId: string;
  typeKey: string;
  slug: string;
  typeName: string;
  /** Every type's name by key, to label a back link to the type page the puzzle was opened from. */
  typeNames: Record<string, string>;
  category: string;
  title: string;
  difficulty: number;
  payload: SolverProps["payload"];
  initialState: SolverProps["initialState"];
  /** When the account saved `initialState`, or null when it holds none. */
  savedAt: number | null;
  completion: { durationMs: number | null } | null;
  /** A signed-in player's epilogue for a puzzle they solved earlier; signed out it is fetched from the stored answer. */
  epilogue?: string | string[] | null;
  signedIn: boolean;
  /** A signed-in player who has not turned the morning email on. */
  wantsEmail?: boolean;
  /** A signed-in player's rating of a puzzle they have solved: liked, not for them, or none. */
  rating?: boolean | null;
  chessNotation?: SolverProps["chessNotation"];
  trail?: boolean;
  leadIn?: string;
  /** What the title's term means: under the solver on a touch layout, where a line above it would push the board off the screen. */
  termNote?: string;
  signInHref: string;
  nextHref: string | null;
  /** The solved footer's wording for `nextHref`, where "Next in volume" does not fit. */
  nextLabel?: string;
  /** Harder puzzles not yet solved on the account: the solved footer offers the way to them while one is not solved here either. */
  harderIds?: string[];
  /** Set on a puzzle of a Desk case file: the solved footer's way back to it. */
  deskCaseHref?: string | null;
  /** Set on a trail step: the fact it yields, if any, shown on the solved footer beside a link to the case. */
  caseFile?: { fact: string | null } | null;
  /** What the solved footer's Share leads to: the puzzle's path (the trail's landing on a step), and a daily's date. */
  share: { to: string; dailyDate: string | null };
};

export function SolveChrome(props: SolveChromeProps) {
  const Solver = getSolver(props.typeKey);
  if (!Solver) {
    return (
      <section className="flex flex-col gap-4">
        <Credit
          level={1}
          top={props.category}
          bottom={props.title}
          className="[&>span:last-child]:text-4xl [&>span:last-child]:break-words sm:[&>span:last-child]:text-5xl"
        />
        <Badge variant="difficulty" level={props.difficulty} />
        <p>The solver for {props.typeName} is not open yet.</p>
      </section>
    );
  }
  return <SolveBoard {...props} Solver={Solver} />;
}

/** The solve section's bottom padding plus the solved footer's, which the epilogue stops short of. */
const EPILOGUE_INSET = 28;

/**
 * A summing-up in lines: the solved footer's one scroll area on desktop. It takes what the section has left
 * under the rest of the footer, whatever that holds (a lead-in, a fact, a second link), cut at a whole line.
 */
function EpilogueLines({ lines, shown }: { lines: string[]; shown: boolean }) {
  const list = useRef<HTMLOListElement>(null);
  const section = useRef<HTMLElement>(null);
  // Found from the list: a ref the chrome holds is still detached when this effect runs after a suspended reveal.
  useLayoutEffect(() => {
    section.current = list.current?.closest<HTMLElement>("section") ?? null;
  }, []);
  useWholeRows(list, section, shown ? "li" : undefined, EPILOGUE_INSET);
  return (
    <div className="contents panel:order-last panel:block panel:basis-full">
      <ol
        ref={list}
        data-testid="epilogue"
        className="flex max-w-prose list-none flex-col gap-1 panel:panel-scroll"
      >
        {lines.map((line) => (
          <li key={line} className="whitespace-pre-line">
            {line}
          </li>
        ))}
      </ol>
    </div>
  );
}

function SolveBoard({
  puzzleId,
  typeKey,
  slug,
  typeName,
  typeNames,
  category,
  title,
  difficulty,
  payload,
  initialState,
  savedAt,
  completion,
  epilogue: solvedEpilogue = null,
  Solver,
  signedIn,
  wantsEmail = false,
  rating = null,
  chessNotation,
  trail,
  leadIn,
  termNote,
  signInHref,
  nextHref,
  nextLabel = "Next in volume",
  caseFile,
  harderIds = [],
  deskCaseHref = null,
  share,
}: SolveChromeProps & { Solver: ComponentType<SolverProps> }) {
  const stage = stageSolveTypes.has(typeKey);
  // A stage type is one screen with its own brief line, which its rules would push off it.
  const rules = stage ? null : rulesFor(typeKey, payload, { trail, slug });
  const boardOnly = boardOnlySolveTypes.has(typeKey);
  const panelLayout = panelSolveTypes.has(typeKey);
  const rulesInPanel = rulesInPanelTypes.has(typeKey);
  const rulesColumn = panelLayout && !rulesInPanel;
  // Held here, outside the keyed solver, so Reset leaves the rules as the player had them.
  const [rulesOpen, setRulesOpen] = useState(
    () => typeof window === "undefined" || !hasSeenRules(typeKey),
  );
  const [solvedMs, setSolvedMs] = useState<number | null>(
    completion ? (completion.durationMs ?? 0) : null,
  );
  const [arrivedThrough, setArrivedThrough] = useState<string | null>(null);
  const [epilogue, setEpilogue] = useState<string | string[] | null>(
    solvedEpilogue,
  );
  const [awaitingEpilogue, setAwaitingEpilogue] = useState(false);
  // The epilogue is asked for once, and never after a solve here.
  const epilogueSettled = useRef(false);
  const hydrated = useHydrated();
  // Signed out, what has been solved is known only to this device.
  const offerHarder = useSyncExternalStore(
    subscribeNothing,
    () => harderIds.some((id) => peekProgress(id)?.completedAt === undefined),
    () => harderIds.length > 0,
  );
  const [rungProblems, setRungProblems] = useState<RungProblem[]>();
  const [wrongParts, setWrongParts] = useState<WrongPart[]>();
  const [notice, setNoticeState] = useState<{ kind: Notice; text: string } | null>(null);
  const setNotice = useCallback(
    (kind: Notice | null) =>
      setNoticeState(
        kind && { kind, text: kind === "cell-sign-in" ? "" : noticeText[kind] },
      ),
    [],
  );
  const touch = useTouch();
  const padOff = usePadOff();
  const [attempt, setAttempt] = useState(0);
  const printable = PRINTABLE_TYPES.has(typeKey);
  // A printed page is the puzzle as set: while the browser prints, the solver is remounted empty, then put back as it was.
  const [printing, setPrinting] = useState(false);
  const [resumeFrom, setResumeFrom] = useState<SolverProps["initialState"] | undefined>();
  const liveState = useRef<SolverProps["initialState"] | undefined>(undefined);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [localState, setLocalState] = useState<unknown>(undefined);
  const localRead = useRef(false);
  /** The guest page kept for offline play: it cannot tell a signed-in player from a guest. */
  const onSavedCopy = useRef(false);
  const [tracker] = useState(() =>
    createPlayTracker({
      underway: initialState !== null,
      solved: completion !== null,
    }),
  );
  const fire = useCallback(
    (kinds: ReturnType<typeof tracker.edit>) =>
      kinds.forEach((kind) => trackEvent({ kind, puzzleId })),
    [puzzleId, tracker],
  );
  const solveMode = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = solveMode.current;
    section?.setAttribute("data-solve-mode", "");
    return () => section?.removeAttribute("data-solve-mode");
  }, []);
  // A player who reaches a step has been into the case file: going back finds it open, with nothing left to untie.
  const inTrail = Boolean(caseFile);
  useEffect(() => {
    if (inTrail) markCaseOpen();
  }, [inTrail]);
  const edits = useRef(0);
  /** Set while the copy on the board is still to be validated. */
  const checkingCopy = useRef<Promise<void>>(undefined);
  const saveTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pendingState = useRef<
    Parameters<SolverProps["onStateChange"]>[0] | null
  >(null);
  /** Puts the account's state, or the empty board, back in place of a copy that cannot be used. */
  const dropCopy = useCallback(() => {
    setLocalState(null);
    setResumeFrom(undefined);
    clearTimeout(saveTimeout.current);
    pendingState.current = null;
    liveState.current = undefined;
    edits.current = 0;
  }, []);
  const copyBlamed = useCallback(() => edits.current === 0 || checkingCopy.current !== undefined, []);
  // Before paint, and so before any move the hydrated board can take: a copy put on it later would drop that move.
  useLayoutEffect(() => {
    let current = true;
    const savedCopy = claimSavedCopy();
    if (savedCopy) onSavedCopy.current = true;
    const stored = peekProgress(puzzleId);
    localRead.current = true;
    if (stored) tracker.resume();
    // Work carried on offline from the very state this page was rendered with is ahead of it.
    const carriedOn =
      !signedIn ||
      (stored?.base ?? null) === savedAt ||
      stored?.sent?.some((state) => sameState(state, initialState));
    const ahead = (carriedOn && stored) || readTakenOver(puzzleId, savedAt);
    const copy = ahead && !sameState(ahead.state, initialState) ? (ahead.state ?? null) : null;
    // This runs again when the page is rendered afresh: a board the player has moved on is never replaced.
    const untouched = edits.current === 0;
    setLocalState((held: unknown) => (untouched ? copy : (held ?? null)));
    if (stored?.completedAt !== undefined) setSolvedMs((shown) => shown ?? stored.durationMs ?? 0);

    // Checked once shown, because the check loads code.
    const check = checkProgress(puzzleId).then((checked) => {
      if (!current) return;
      checkingCopy.current = undefined;
      const invalid = checked.status === "invalid";
      if (invalid && untouched && copy !== null) dropCopy();
      if (savedCopy && (invalid || !stored)) setNotice("offline-copy");
      if (stored?.completedAt === undefined) return;
      if (invalid) return setSolvedMs(completion && (completion.durationMs ?? 0));
      if (!signedIn && !epilogueSettled.current) {
        epilogueSettled.current = true;
        setAwaitingEpilogue(true);
        revealEpilogue(puzzleId, stored.state)
          .catch(() => null)
          .then((lines) => {
            if (lines) setEpilogue((shown) => shown ?? lines);
            setAwaitingEpilogue(false);
          });
      }
    });
    checkingCopy.current = untouched && copy !== null ? check : undefined;
    return () => {
      current = false;
    };
    // The account's state is read as it was when the page was rendered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzleId, signedIn, savedAt, tracker, setNotice, dropCopy]);
  const resumeLocal = localState != null;
  const [pending, startTransition] = useTransition();
  const timer = usePuzzleTimer(solvedMs === null);
  const readAnswer = useRef<ReadAnswer | null>(null);
  const latestCheck = useRef<() => void>(undefined);
  /** A Check pressed offline, to run once on reconnecting. */
  const queuedCheck = useRef<{ edit: number; durationMs: number } | null>(null);
  /** Whether a signed-in player's work has gone to the device because it could not reach the account. */
  const keptOnDevice = useRef(false);
  const saving = useRef<Promise<void>>(undefined);
  const base = useRef(savedAt);
  /** Saves whose answer never came back. */
  const sent = useRef<unknown[]>([]);
  const solvedFooter = useRef<HTMLElement>(null);
  const focusSolvedFooter = useRef(false);
  const solved = solvedMs !== null;
  const slotControls = ownsSlotControls.has(typeKey) && !solved;
  /** The solver and its pad are one screen, so nothing of the chrome's may take height from it. */
  const oneScreen = slotControls && !padOff;
  // With its pad put away such a type's slot is empty, but the way back to the pad is in the menu.
  const menuAlways = stage || slotControls;
  const launchOrigin = useSyncExternalStore(
    subscribeLaunchOrigin,
    readLaunchOrigin,
    () => null,
  );
  const back = backTarget(
    caseFile ? CASE_FILE_PATH : launchOrigin,
    typeKey,
    typeName,
    typeNames,
  );
  const another = anotherPuzzleLink(typeKey, arrivedThrough, share.dailyDate !== null);
  /** A trail step leads to the next clue, or, while none is open, to any other puzzle. */
  const onward = nextHref ? { href: nextHref, label: nextLabel } : anotherPuzzleLink(typeKey, ANY_KIND.key);
  const installOffer = useInstallOffer();
  const solvedLine = useSolvedLine();
  // In the panel the footer's place depends on its epilogue, which script cuts to size: the footer is held back
  // until the epilogue is here and can be cut, so it never moves. Solve mode holds it only for a late epilogue.
  const epilogueUncut = Array.isArray(epilogue) && !hydrated;
  const compactStamp =
    boardOnly ||
    narrowPanelSolveTypes.has(typeKey) ||
    Boolean(caseFile) ||
    Array.isArray(epilogue);
  const deviceKeyboard = useDeviceKeyboard();
  const [reporting, setReporting] = useState(false);
  const openReport = useCallback(() => setReporting(true), []);
  const keyboardInset = useKeyboardInset(deviceKeyboard);

  useEffect(() => {
    if (!solved || !focusSolvedFooter.current) return;
    focusSolvedFooter.current = false;
    solvedFooter.current?.focus();
  }, [solved]);

  const registerCheck = useCallback<SolverProps["registerCheck"]>((read) => {
    readAnswer.current = read;
  }, []);

  const carriedFrom = useCallback(() => {
    base.current = readTakenOver(puzzleId, base.current)?.savedAt ?? base.current;
    return { base: base.current, sent: sent.current };
  }, [puzzleId]);

  const keepOnDevice = useCallback(
    (state: unknown) => {
      writeProgress(puzzleId, typeKey, state, carriedFrom());
      keptOnDevice.current = true;
    },
    [puzzleId, typeKey, carriedFrom],
  );

  const sendSave = useCallback(async () => {
    const state = pendingState.current;
    if (state === null) return;
    // Kept pending, so it is saved to the account on reconnecting.
    if (isOffline()) return keepOnDevice(state);
    pendingState.current = null;
    try {
      const result = await saveState(puzzleId, state, ...(keptOnDevice.current ? [carriedFrom()] : []));
      if (!result.ok) return setNotice(result.error === "moved_on" ? "moved-on" : "not-saved");
      base.current = result.savedAt;
      sent.current = [];
      setNoticeState((shown) => (shown?.kind === "service-save" || shown?.kind === "not-saved" ? null : shown));
      if (!keptOnDevice.current) return;
      if (pendingState.current !== null) return keepOnDevice(pendingState.current);
      clearProgress(puzzleId);
      keptOnDevice.current = false;
    } catch (error) {
      // The server's failure as much as the network's: the work stays here until the account takes it.
      if (!isNetworkError(error)) setNotice(isOutage(error) ? "service-save" : "not-saved");
      // Once each: a save tried again and again through an outage would leave no room for the ones after it.
      if (sent.current.length < MAX_SENT_SAVES && !sent.current.some((held) => sameState(held, state))) {
        sent.current = [...sent.current, state];
      }
      pendingState.current ??= state;
      keepOnDevice(pendingState.current);
    }
  }, [puzzleId, setNotice, keepOnDevice, carriedFrom]);

  const flushSave = useCallback(async () => {
    clearTimeout(saveTimeout.current);
    // Held work names the save it follows, so it waits for that one's answer.
    if (keptOnDevice.current) await saving.current;
    saving.current = sendSave();
    return saving.current;
  }, [sendSave]);

  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") flushSave();
    };
    window.addEventListener("pagehide", flushSave);
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () => {
      window.removeEventListener("pagehide", flushSave);
      document.removeEventListener("visibilitychange", flushWhenHidden);
      flushSave();
    };
  }, [flushSave]);

  useEffect(() => {
    latestCheck.current = check;
  });

  // On reconnecting: the save that could not be sent, then the Check pressed while offline.
  useEffect(() => {
    const resume = () => {
      if (isOffline() || document.visibilityState === "hidden") return;
      flushSave();
      if (queuedCheck.current) latestCheck.current?.();
    };
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    const retry = setInterval(() => (queuedCheck.current || keptOnDevice.current) && resume(), RETRY_CHECK_MS);
    return () => {
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
      clearInterval(retry);
    };
  }, [flushSave]);

  const requestCheck = useCallback(() => latestCheck.current?.(), []);

  const onStateChange = useCallback<SolverProps["onStateChange"]>(
    (state) => {
      liveState.current = state;
      markRulesSeen(typeKey);
      edits.current++;
      setWrongParts(undefined);
      if (solved) return;
      if (!signedIn) {
        if (localRead.current) {
          fire(tracker.edit());
          writeProgress(puzzleId, typeKey, state);
        }
        return;
      }
      fire(tracker.edit());
      clearTimeout(saveTimeout.current);
      pendingState.current = state;
      // Written at once: a reload would not wait for the save to fail.
      if (isOffline() || keptOnDevice.current) keepOnDevice(state);
      // Moves on a copy that turns out unreadable are dropped with it, so they wait for the check rather than reach the account.
      saveTimeout.current = setTimeout(() => {
        if (checkingCopy.current) checkingCopy.current.then(flushSave);
        else flushSave();
      }, SAVE_DEBOUNCE_MS);
    },
    [puzzleId, typeKey, signedIn, solved, flushSave, fire, tracker, keepOnDevice],
  );

  function check() {
    if (pending || solved) return;
    const queued = queuedCheck.current;
    queuedCheck.current = null;
    const answer = readAnswer.current?.();
    if (answer === null || answer === undefined) return setNotice("incomplete");
    const checkedEdit = edits.current;
    // A Check queued offline keeps the time it was pressed at, unless the answer has moved on since.
    const durationMs = queued?.edit === checkedEdit ? queued.durationMs : timer.read();
    const queue = () => {
      queuedCheck.current = { edit: checkedEdit, durationMs };
      setNotice("offline");
    };
    if (isOffline()) return queue();
    startTransition(async () => {
      await flushSave();
      try {
        const response = await checkAnswer(puzzleId, answer, {
          mode: "full",
          durationMs,
        });
        if (!response.ok) return setNotice("error");
        if (response.result.correct) {
          if (!signedIn || keptOnDevice.current) completeProgress(puzzleId, durationMs);
          // A solved puzzle takes no more saves: a grid still held here goes with the next page load's merge.
          pendingState.current = null;
          fire(tracker.solve());
          setNotice(null);
          epilogueSettled.current = true;
          setEpilogue(response.result.epilogue ?? null);
          focusSolvedFooter.current = true;
          setArrivedThrough(readQuickPlayKind());
          // A trail step's footer already carries the case-file line, and a saved copy may be a signed-in player's.
          // A way to a case file or to the harder puzzles takes the line's room, so no line is picked, or recorded as shown, beside it.
          if (!caseFile && !deskCaseHref && !offerHarder && !onSavedCopy.current) {
            solvedLine.choose({ puzzleId, signedIn, daily: share.dailyDate !== null, wantsEmail });
          }
          setSolvedMs(durationMs);
        } else if (edits.current === checkedEdit) {
          setRungProblems(response.result.rungProblems);
          setWrongParts(response.result.wrongParts);
          setNotice("wrong");
        }
      } catch (error) {
        if (isNetworkError(error)) return queue();
        setNotice(isOutage(error) ? "service-check" : "error");
      }
    });
  }

  const checkCell = useCallback<NonNullable<SolverProps["checkCell"]>>(
    async (row, col, value) => {
      if (isOffline()) {
        setNotice("offline-action");
        return null;
      }
      if (!signedIn) {
        setNotice("cell-sign-in");
        return null;
      }
      const response = await checkAnswer(puzzleId, null, {
        mode: "cell",
        row,
        col,
        value,
      }).catch(failedRequest);
      if (typeof response !== "string" && response?.ok) {
        trackEvent({ kind: "hint_used", puzzleId });
        return response.result.correct;
      }
      setNotice(typeof response === "string" ? response : "error");
      return null;
    },
    [puzzleId, signedIn, setNotice],
  );

  const revealCellValue = useCallback<NonNullable<SolverProps["revealCell"]>>(
    async (row, col) => {
      if (isOffline()) {
        setNotice("offline-action");
        return null;
      }
      if (!signedIn) {
        setNotice("cell-sign-in");
        return null;
      }
      const response = await revealCell(puzzleId, row, col).catch(failedRequest);
      if (typeof response !== "string" && response?.ok) {
        trackEvent({ kind: "hint_used", puzzleId });
        return response.value;
      }
      setNotice(typeof response === "string" ? response : "error");
      return null;
    },
    [puzzleId, signedIn, setNotice],
  );

  useEffect(() => {
    if (!printable) return;
    const before = () =>
      flushSync(() => {
        setResumeFrom(liveState.current);
        setPrinting(true);
      });
    const after = () => setPrinting(false);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [printable]);

  const print = useCallback(() => {
    trackEvent({ kind: "printed", puzzleId });
    window.print();
  }, [puzzleId]);

  function reset() {
    if (solved) return;
    liveState.current = undefined;
    setResumeFrom(undefined);
    clearTimeout(saveTimeout.current);
    pendingState.current = null;
    readAnswer.current = null;
    queuedCheck.current = null;
    writePendingTaps(puzzleId, []);
    setNotice(null);
    setSolvedMs(null);
    setEpilogue(null);
    setRungProblems(undefined);
    setWrongParts(undefined);
    setAttempt((value) => value + 1);
    timer.reset();
    clearProgress(puzzleId);
    if (!signedIn) return;
    startTransition(async () => {
      try {
        const result = await clearState(puzzleId);
        if (!result.ok) return setNotice("not-saved");
        base.current = null;
        sent.current = [];
        keptOnDevice.current = false;
      } catch {
        setNotice("not-saved");
      }
    });
  }

  const { line, streak } = solvedLine;
  const footerLine =
    deskCaseHref ? (
      <FooterLine testId="desk-case-link">
        <Link href={deskCaseHref} prefetch={false} className={cn(footerLinePress, "touch:flex touch:items-center")}>
          <FooterLineAction>The case file</FooterLineAction>
        </Link>
      </FooterLine>
    ) : offerHarder ? (
      <FooterLine testId="harder-link">
        <Link href={WHOLE_STORY_PATH} prefetch={false} className={cn(footerLinePress, "touch:flex touch:items-center")}>
          <FooterLineAction>Ready for something harder?</FooterLineAction>
        </Link>
      </FooterLine>
    ) : line === "install" ? (
      installOffer && <InstallLine offer={installOffer} onDismiss={solvedLine.clear} />
    ) : line ? (
      <PromptLine
        id={line}
        streak={streak}
        next={`/puzzles/${typeKey}/${slug}`}
        onDismiss={solvedLine.clear}
        onAsk={() => solvedLine.ask(true)}
      />
    ) : solvedLine.asked ? (
      <FooterLine testId="daily-email-sent">
        <p role="status" className="m-0 min-w-0">
          Check your email and press Confirm.
        </p>
      </FooterLine>
    ) : streak >= STREAK_BEFORE_PROMPT ? (
      <FooterLine testId="local-streak">
        <p className="m-0 min-w-0">{streak} days running.</p>
      </FooterLine>
    ) : null;

  const solver = (
    <Solver
      key={printing ? "print" : resumeLocal ? "local" : "initial"}
      payload={payload}
      initialState={
        printing
          ? null
          : resumeFrom !== undefined
            ? resumeFrom
            : attempt === 0
              ? resumeLocal
                ? localState
                : initialState
              : null
      }
      onStateChange={printing ? noop : onStateChange}
      registerCheck={registerCheck}
      requestCheck={requestCheck}
      requestReset={reset}
      solved={solved && !printing}
      chessNotation={chessNotation}
      trail={trail}
      slug={slug}
      leadIn={leadIn}
      rungProblems={printing ? undefined : rungProblems}
      wrongParts={printing ? undefined : wrongParts}
      notice={stage ? notice : undefined}
      checkCell={solved ? undefined : checkCell}
      revealCell={solved ? undefined : revealCellValue}
    />
  );

  return (
    <SolveSlotProvider value={slot}>
      <section
        ref={solveMode}
        data-solve-mode
        data-solved={solved || undefined}
        className={cn(
          "group/solve [--rules-w:clamp(13rem,25vw,21rem)] flex flex-col gap-6 desk:gap-3 panel:grid panel:h-[calc(100dvh-5.625rem-var(--lead-in,0px))] desk:pb-3 panel:min-h-[30rem] panel:grid-rows-[auto_auto_auto_minmax(0,1fr)_auto_auto_auto_auto] panel:gap-x-6 panel:gap-y-0 panel:[--solver-height:max(calc(100dvh-176px-var(--lead-in,0px)),24rem)] touch:h-full touch:min-h-0 touch:gap-0",
          // Open in the panel layout, the rules take a column of their own on the left, so the panel keeps its height.
          rulesColumn && "panel:relative panel:has-[[data-how-to-play][open]]:pl-[calc(var(--rules-w)+1.5rem)]",
          narrowPanelSolveTypes.has(typeKey)
            ? "panel:grid-cols-[minmax(0,1fr)_18rem]"
            : "panel:grid-cols-[minmax(0,1fr)_24rem]",
          // Two 4:3 panes side by side, in what the screen has left under and over them (22.5rem of chrome).
          stage && "desk:mx-auto desk:w-full desk:flex-1 desk:max-w-[max(44rem,calc((100dvh-22.5rem)*8/3+1rem))] desk:pb-0",
        )}
      >
        <PrintHeader typeKey={typeKey} typeName={typeName} difficulty={difficulty} title={title} payload={payload} />
        <header
          data-print-hide
          className={cn(
            "flex flex-col gap-3 desk:flex-row desk:items-center desk:gap-4 desk:border-b-2 desk:border-border desk:py-2 panel:col-span-2 panel:row-start-1 panel:mb-3 touch:-order-2 touch:flex-row touch:items-center touch:border-b-2 touch:border-border touch:pt-[max(0.5rem,env(safe-area-inset-top))] touch:pr-[max(1rem,env(safe-area-inset-right))] touch:pb-2 touch:pl-[max(0.5rem,env(safe-area-inset-left))] touch:has-data-stage-controls:gap-1.5 max-[340px]:touch:gap-0.5 max-[340px]:touch:pr-2",
            rulesColumn && "panel:group-has-[[data-how-to-play][open]]/solve:ml-[calc(-1*var(--rules-w)-1.5rem)]",
          )}
        >
          <div className="desk:hidden touch:hidden">
            <BackLink href={back.href} label={back.label} prefetch={caseFile ? false : undefined} />
          </div>
          <Link
            href={back.href}
            prefetch={caseFile ? false : undefined}
            aria-label={back.label}
            className="hidden size-11 shrink-0 items-center justify-center focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring desk:flex touch:flex"
          >
            <ChevronLeftIcon aria-hidden="true" />
          </Link>
          <div className={cn("contents", stage && "touch:flex touch:min-w-0 touch:flex-1 touch:flex-col touch:items-start")}>
            <Credit
              level={1}
              top={category}
              bottom={title}
              className={cn(
                "[&>span:last-child]:text-4xl [&>span:last-child]:break-words sm:[&>span:last-child]:text-5xl desk:min-w-0 desk:[&>span:first-child]:hidden desk:[&>span:last-child]:truncate desk:[&>span:last-child]:text-3xl touch:min-w-0 touch:[&>span:first-child]:hidden touch:[&>span:last-child]:truncate",
                stage
                  ? "touch:max-w-full touch:leading-tight touch:[&>span:last-child]:text-base max-[380px]:touch:[&>span:last-child]:text-sm max-[340px]:touch:[&>span:last-child]:text-xs"
                  : "desk:flex-1 touch:flex-1 touch:[&>span:last-child]:text-lg",
              )}
            />
            <div className={cn("flex items-center gap-4 desk:shrink-0 touch:shrink-0", stage && "desk:order-2 desk:ml-auto")}>
              <Badge
                variant="difficulty"
                level={difficulty}
                className="touch:hidden"
              />
              <p className={cn("inline-block min-w-[5ch] font-mono text-lg tabular-nums", stage && "touch:text-sm touch:leading-tight")}>
                {localState === undefined ? null : (
                  <>
                    <span className="sr-only">Elapsed time </span>
                    {formatDuration(solved ? solvedMs : timer.displayMs)}
                  </>
                )}
              </p>
            </div>
          </div>
          {stage && !solved && (
            <div data-stage-controls="" className="flex shrink-0 gap-3 desk:order-1 desk:pl-2 touch:gap-1.5">
              <Button
                className="touch:px-2.5 touch:text-xs"
                onClick={check}
                disabled={!hydrated || pending}
              >
                Check
              </Button>
              <Button
                variant="secondary"
                className="touch:px-2.5 touch:text-xs"
                onClick={reset}
                disabled={pending}
              >
                Reset
              </Button>
            </div>
          )}
          <button
            type="button"
            onClick={openReport}
            disabled={!hydrated}
            className={cn(reportLinkClass, "self-start desk:shrink-0 desk:self-center touch:hidden", stage && "desk:order-3")}
          >
            Report a problem
          </button>
          {printable && (
            <button
              type="button"
              onClick={print}
              disabled={!hydrated}
              className={cn(reportLinkClass, "self-start desk:shrink-0 desk:self-center touch:hidden", stage && "desk:order-3")}
            >
              Print
            </button>
          )}
          <Deferred
            load={loadPuzzleMenu}
            props={{
              deviceKeyboard: stage ? undefined : deviceKeyboard,
              always: menuAlways,
              onReport: openReport,
              onPrint: printable ? print : undefined,
            }}
            fallback={<PuzzleMenuButton always={menuAlways} />}
          />
        </header>

        <div
          key={attempt}
          data-print-flow
          role={touch ? "region" : undefined}
          aria-label={touch ? title : undefined}
          tabIndex={touch ? 0 : undefined}
          className={cn(
            "relative panel:contents touch:min-h-0 touch:overflow-y-auto touch:px-4 touch:[--solver-height:100cqh]",
            // The folded "How to play" line (1.5rem) is not the board's to fill.
            rules && "touch:[--solver-height:calc(100cqh-1.5rem)]",
            stage && "desk:flex desk:flex-1 desk:flex-col",
            oneScreen && "not-print:touch:flex not-print:touch:flex-col",
            stage && solved ? "touch:shrink-0" : "touch:flex-1 touch:[container-type:size]",
          )}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.defaultPrevented &&
              event.target instanceof Element &&
              !event.target.closest("button, a, input, textarea, select, summary")
            ) {
              check();
            }
          }}
        >
          {rules && (
            <HowToPlay
              typeKey={typeKey}
              rules={rules}
              open={rulesOpen}
              onOpenChange={setRulesOpen}
              className={cn(
                panelLayout && panelRulesClass(narrowPanelSolveTypes.has(typeKey), rulesInPanel),
                wideSolveTypes.has(typeKey) && wideRulesClass,
              )}
            />
          )}
          <div className="contents" inert={solved && !stage} data-testid="solver">
            {resumeLocal && !printing ? (
              <CopyBoundary blamed={copyBlamed} onUnreadable={dropCopy}>
                {solver}
              </CopyBoundary>
            ) : (
              solver
            )}
          </div>
          {termNote && (
            <p data-print-hide className="hidden shrink-0 py-3 text-sm touch:block">
              {termNote}
            </p>
          )}
          {!stage && !oneScreen && !ownsTouchControls.has(typeKey) && (
            <div data-print-hide className="hidden gap-3 py-4 touch:flex touch:group-has-[[data-solve-slot]:not(:empty)]/solve:hidden touch:group-has-[[data-how-to-play][open]]/solve:sticky touch:group-has-[[data-how-to-play][open]]/solve:bottom-0 touch:group-has-[[data-how-to-play][open]]/solve:z-20 touch:group-has-[[data-how-to-play][open]]/solve:bg-background">
              {!ownsCheckButton.has(typeKey) && (
                <Button onClick={check} disabled={!hydrated || pending || solved}>
                  Check
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={reset}
                disabled={pending || solved}
              >
                Reset
              </Button>
            </div>
          )}
          {/* Solve mode shows no menu without something in the bottom slot, so the link sits under the board. Where the header always has the menu, a link here would repeat it, and overflow a one-screen type. */}
          {!menuAlways && (
          <button
            type="button"
            data-print-hide
            onClick={openReport}
            disabled={!hydrated}
            className={cn(reportLinkClass, "hidden min-h-11 shrink-0 touch:block touch:group-has-[[data-solve-slot]:not(:empty)]/solve:hidden")}
          >
            Report a problem
          </button>
          )}
          {!menuAlways && printable && (
            <button
              type="button"
              data-print-hide
              onClick={print}
              disabled={!hydrated}
              className={cn(reportLinkClass, "hidden min-h-11 shrink-0 touch:block touch:group-has-[[data-solve-slot]:not(:empty)]/solve:hidden")}
            >
              Print
            </button>
          )}
        </div>

        {!stage && (
          <>
            <div
              data-print-hide
              className={cn(
                "flex flex-wrap gap-3 panel:col-start-2 panel:row-start-6 panel:pt-4 panel:pb-3 touch:hidden",
                // Only as wide as its buttons, leaving the row's end to the folded "How to play".
                !narrowPanelSolveTypes.has(typeKey) && "panel:justify-self-start",
                solved && "panel:hidden",
                !ownsTouchControls.has(typeKey) &&
                  !ownsSlotControls.has(typeKey) &&
                  "touch:group-has-[[data-solve-slot]:not(:empty)]/solve:flex touch:mx-auto touch:w-full touch:max-w-xl touch:shrink-0 touch:px-4 touch:py-1",
              )}
            >
              {!ownsCheckButton.has(typeKey) && (
                <Button onClick={check} disabled={!hydrated || pending || solved}>
                  Check
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={reset}
                disabled={pending || solved}
              >
                Reset
              </Button>
            </div>

            <div
              data-print-hide
              role="status"
              aria-live="polite"
              className="min-h-6 panel:col-start-2 panel:row-start-7 touch:-order-1 touch:shrink-0 touch:truncate touch:px-4 touch:py-1 touch:empty:min-h-0 touch:empty:py-0"
            >
              {notice?.kind === "cell-sign-in" ? (
                <p className="touch:truncate">
                  <Link href={signInHref} className="underline underline-offset-4">
                    Sign in
                  </Link>{" "}
                  to check or reveal individual cells.
                </p>
              ) : (
                notice && (
                  <p className={/^(offline|moved|service)/.test(notice.kind) ? "touch:whitespace-normal" : "touch:truncate"}>
                    {`${(notice.kind === "wrong" && rules?.wrong) || notice.text}${
                      notice.kind === "wrong" && wrongParts?.length
                        ? ` ${wrongParts.length} ${wrongParts.length === 1 ? "part is" : "parts are"} marked wrong.`
                        : ""
                    }`}
                  </p>
                )
              )}
            </div>
          </>
        )}

        {solved && (
          <footer
            data-print-hide
            ref={solvedFooter}
            tabIndex={-1}
            data-testid="solved-footer"
            className={cn(
              "flex flex-wrap items-center gap-x-12 gap-y-14 p-4 outline-none desk:gap-x-4 desk:gap-y-6 panel:col-start-2 panel:relative panel:row-start-8 touch:gap-x-4 touch:gap-y-2 touch:py-3 touch:overflow-y-auto",
              stage
                ? "desk:flex-nowrap desk:gap-x-6 desk:py-2 touch:min-h-0 touch:flex-1 touch:content-start touch:gap-y-5 touch:pt-6 touch-flat:flex-nowrap touch-flat:py-0"
                : "touch:max-h-[37dvh] touch:shrink-0",
              caseFile &&
                "panel:min-h-0 panel:panel-scroll panel:border-b-0 panel:pr-4 panel:pb-4",
              // In the 18rem panel the stacked buttons stand taller than the stamp, which the gaps give back.
              signedIn && narrowPanelSolveTypes.has(typeKey) && "panel:gap-y-4",
              awaitingEpilogue && "panel:hidden touch:hidden",
              epilogueUncut && "panel:hidden",
            )}
          >
            <div
              className={cn(
                "relative isolate grid size-(--hole-size) shrink-0 place-items-center [--hole-size:264px] touch:[--hole-size:168px]",
                stage && "touch-flat:[--hole-size:84px]",
                compactStamp ? "desk:[--hole-size:120px]" : "desk:[--hole-size:216px]",
              )}
            >
              <BulletHole data-testid="solved-hole" />
              <Suspense fallback={null}>
                <SolvedStamp
                  delay={0.3}
                  data-testid="solved-stamp"
                  className={cn(
                    "touch:text-5xl",
                    stage && "touch-flat:border-2 touch-flat:px-1 touch-flat:text-2xl",
                    compactStamp && "desk:border-2 desk:px-2 desk:text-3xl",
                  )}
                />
              </Suspense>
            </div>
            {/* In the panel and under touch the column keeps to the room beside the stamp, and the rating buttons stack in it. */}
            <div className={cn("flex flex-col items-start gap-3 panel:min-w-0 panel:flex-1 panel:basis-0 panel:gap-2", stage ? "shrink-0 touch-flat:gap-1" : "touch:min-w-0 touch:flex-1 touch:basis-32 touch:gap-2")}>
              <ShareResult
                puzzleId={puzzleId}
                title={title}
                typeName={typeName}
                typeKey={typeKey}
                dailyDate={share.dailyDate}
                durationMs={solvedMs}
                signedIn={signedIn}
                to={share.to}
              >
                {signedIn && <RatingButtons puzzleId={puzzleId} initial={rating} />}
              </ShareResult>
            </div>
            {typeof epilogue === "string" && (
              <p data-testid="epilogue">{epilogue}</p>
            )}
            {Array.isArray(epilogue) && (
              <EpilogueLines
                lines={epilogue}
                shown={!awaitingEpilogue && !epilogueUncut}
              />
            )}
            {caseFile?.fact && (
              <p data-testid="trail-fact" className={cn("m-0 max-w-prose basis-full", stage && "desk:flex-1 desk:basis-0 touch-flat:flex-1 touch-flat:basis-0 touch-flat:text-xs")}>
                For the case file: {caseFile.fact}
              </p>
            )}
            {caseFile ? (
              <div className={cn("flex flex-wrap gap-3", stage ? "desk:ml-auto desk:shrink-0 touch-flat:shrink-0 touch-flat:flex-nowrap" : "desk:basis-full", !stage && "panel:gap-2 panel:*:px-3")}>
                <Button asChild variant="secondary">
                  <Link href="/snowed-in" prefetch={false}>
                    The case file
                  </Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href={onward.href} prefetch={false}>
                    {onward.label}
                  </Link>
                </Button>
              </div>
            ) : solvedLine.asking ? (
              <DailyEmailForm onSent={solvedLine.sent} onClose={() => solvedLine.ask(false)} />
            ) : (
              <div className={cn("flex flex-wrap gap-3", footerLine && "min-w-0 flex-1 basis-40 items-center touch:min-[46rem]:flex-none touch:min-[46rem]:flex-col touch:min-[46rem]:items-stretch")}>
                {nextHref && (
                  <Button asChild variant="secondary">
                    <Link href={nextHref} prefetch={false}>
                      {nextLabel}
                    </Link>
                  </Button>
                )}
                {/* On a first solve the line takes the room beside the last button, which wraps to make it, so the footer is no taller. */}
                <div className={footerLine ? "flex min-w-0 flex-1 basis-64 items-center gap-2 touch:min-[46rem]:basis-auto touch:min-[46rem]:flex-col touch:min-[46rem]:items-stretch" : "contents"}>
                  <Button
                    asChild
                    variant="secondary"
                    className={cn(
                      "h-auto min-h-10 max-w-full py-2 text-center whitespace-normal touch:h-auto touch:min-h-11",
                      footerLine && "max-w-[57%] shrink px-2 py-1 leading-3.5 touch:min-[46rem]:max-w-full touch:min-[46rem]:px-5",
                      footerLine && narrowPanelSolveTypes.has(typeKey) && "panel:text-xs panel:leading-3.5",
                    )}
                  >
                    <Link href={another.href} prefetch={false}>
                      {another.label}
                    </Link>
                  </Button>
                  {footerLine}
                </div>
              </div>
            )}
          </footer>
        )}

        <div
          data-print-hide
          ref={setSlot}
          data-testid="solve-slot"
          data-solve-slot
          inert={solved}
          style={
            {
              marginBottom: keyboardInset,
              // Held only while a pad is coming: one put away, or a solved puzzle's, leaves the slot empty.
              "--slot-reserve":
                padOff || solved ? undefined : solveSlotReserve.get(typeKey),
            } as CSSProperties
          }
          className="hidden shrink-0 touch:empty:min-h-[calc(var(--slot-reserve)+max(0.5rem,env(safe-area-inset-bottom)))] touch:mx-auto touch:block touch:w-full touch:max-w-xl touch:pr-[max(0.5rem,env(safe-area-inset-right))] touch:pb-[max(0.5rem,env(safe-area-inset-bottom))] touch:pl-[max(0.5rem,env(safe-area-inset-left))]"
        />
        <p data-print-footer className="hidden print:block">
          Solve and check your answer at {SITE_HOST}/puzzles/{typeKey}/{slug}. Unofficial fan site for the BBC drama Ludwig.
        </p>
        {reporting && (
          <ReportDialog puzzleId={puzzleId} onClose={() => setReporting(false)} />
        )}
      </section>
    </SolveSlotProvider>
  );
}
