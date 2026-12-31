import type { CarriedFrom, LocalProgress, MergeEntry } from "@/lib/forms/local-progress";

const PREFIX = "ludwig:progress:";
const TAPS_PREFIX = "ludwig:taps:";
/** How many unanswered saves are remembered, the earliest ones: once one has not come back, later ones rarely arrive. */
export const MAX_SENT_SAVES = 5;

/** Runs a storage access, returning `fallback` when storage is unavailable. */
function guarded<T>(access: () => T, fallback: T): T {
  try {
    return access();
  } catch {
    return fallback;
  }
}

const removeKey = (key: string) =>
  guarded(() => localStorage.removeItem(key), undefined);

const optionalNumber = (value: unknown) => value === undefined || typeof value === "number";

/** Reads the stored entry with a cheap shape check. Zod loads on demand in `checkEntry`, so saving progress never pulls it into the solve page. */
function readEntry(key: string): LocalProgress | null {
  const raw = guarded(() => localStorage.getItem(key), null);
  if (raw === null) return null;
  try {
    const entry: unknown = JSON.parse(raw);
    if (
      typeof entry === "object" &&
      entry !== null &&
      "typeKey" in entry &&
      typeof entry.typeKey === "string" &&
      "startedAt" in entry &&
      typeof entry.startedAt === "number"
    ) {
      const { base, sent, completedAt, durationMs } = entry as Partial<LocalProgress>;
      if ([base, completedAt, durationMs].every(optionalNumber) && (sent === undefined || Array.isArray(sent))) {
        return entry as LocalProgress;
      }
    }
  } catch {
    // falls through to discard the unreadable entry
  }
  removeKey(key);
  return null;
}

type CheckedEntry =
  | { status: "valid"; entry: LocalProgress }
  /** It failed its schema, and has been removed. */
  | { status: "invalid" }
  /** The schemas could not be loaded, so nothing is known about it and it stays stored. */
  | { status: "unchecked" }
  | { status: "missing" };

/** Validates the stored entry and its state, loading the schemas on demand so the table definitions and zod stay out of the shared bundle. */
async function checkEntry(key: string): Promise<CheckedEntry> {
  if (readEntry(key) === null) return { status: "missing" };
  const schemas = await Promise.all([
    import("@/lib/forms/local-progress"),
    import("@/puzzles/attempt-schemas"),
  ]).catch(() => null);
  if (schemas === null) return { status: "unchecked" };
  const [{ localProgressSchema }, { getAttemptSchema }] = schemas;
  // Read again now: a move made while the schemas loaded has replaced the entry, and only what is judged may be removed.
  const entry = readEntry(key);
  if (entry === null) return { status: "missing" };
  const valid = localProgressSchema.safeParse(entry);
  const state = getAttemptSchema(entry.typeKey)?.safeParse(entry.state);
  if (valid.success && state?.success) {
    return { status: "valid", entry: { ...valid.data, state: state.data } };
  }
  removeKey(key);
  return { status: "invalid" };
}

async function parseEntry(key: string) {
  const checked = await checkEntry(key);
  return checked.status === "valid" ? checked.entry : null;
}

function writeEntry(puzzleId: string, entry: LocalProgress) {
  guarded(
    () => localStorage.setItem(PREFIX + puzzleId, JSON.stringify(entry)),
    undefined,
  );
}

/** The stored entry at once, its state not yet validated, for a board that must have it before it takes a move. */
export function peekProgress(puzzleId: string) {
  return readEntry(PREFIX + puzzleId);
}

export function checkProgress(puzzleId: string) {
  return checkEntry(PREFIX + puzzleId);
}

export function readProgress(puzzleId: string) {
  return parseEntry(PREFIX + puzzleId);
}

/** Whether a signed-out solve of any puzzle of this type is kept on this device. */
export function hasLocalSolve(typeKey: string) {
  const keys = guarded(
    () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX)),
    [],
  );
  return keys.some((key) => {
    const entry = readEntry(key);
    return entry?.typeKey === typeKey && entry.completedAt !== undefined;
  });
}

/** `from` is given for a signed-in player's work that could not reach their account. */
export function writeProgress(
  puzzleId: string,
  typeKey: string,
  state: unknown,
  from?: CarriedFrom,
) {
  const existing = readEntry(PREFIX + puzzleId);
  writeEntry(puzzleId, {
    typeKey,
    state,
    startedAt: existing?.startedAt ?? Date.now(),
    completedAt: existing?.completedAt,
    durationMs: existing?.durationMs,
    base: from ? (from.base ?? undefined) : existing?.base,
    sent: from ? from.sent : existing?.sent,
  });
}

/** Marks the stored entry complete once. A puzzle with no stored entry stays unmarked. */
export function completeProgress(puzzleId: string, durationMs: number) {
  const existing = readEntry(PREFIX + puzzleId);
  if (!existing || existing.completedAt !== undefined) return;
  writeEntry(puzzleId, { ...existing, completedAt: Date.now(), durationMs });
}

export function clearProgress(puzzleId: string) {
  removeKey(PREFIX + puzzleId);
}

type TakenOver = { base: number | null; savedAt: number; state: unknown };
/** Work the account has taken since this document loaded, for a solve page rendered before it was. */
const takenOver = new Map<string, TakenOver>();

export function recordTakenOver(puzzleId: string, taken: TakenOver) {
  takenOver.set(puzzleId, taken);
}

export function readTakenOver(puzzleId: string, base: number | null) {
  const taken = takenOver.get(puzzleId);
  return taken && taken.base === base ? taken : null;
}

/** Spots tapped offline, in scene pixels, waiting for the server to judge them. */
export function readPendingTaps(puzzleId: string): { x: number; y: number }[] {
  return guarded(() => {
    const taps: unknown = JSON.parse(localStorage.getItem(TAPS_PREFIX + puzzleId) ?? "[]");
    return Array.isArray(taps) ? (taps as { x: number; y: number }[]) : [];
  }, []);
}

export function writePendingTaps(puzzleId: string, taps: { x: number; y: number }[]) {
  if (taps.length === 0) return removeKey(TAPS_PREFIX + puzzleId);
  guarded(() => localStorage.setItem(TAPS_PREFIX + puzzleId, JSON.stringify(taps)), undefined);
}

/** Removes every signed-out progress entry on this device, and returns how many there were. */
export function clearAllProgress() {
  const keys = guarded(
    () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX)),
    [],
  );
  for (const key of keys) {
    removeKey(key);
    removeKey(TAPS_PREFIX + key.slice(PREFIX.length));
  }
  return keys.length;
}

export async function readAllProgress(): Promise<MergeEntry[]> {
  const keys = guarded(
    () => Object.keys(localStorage).filter((key) => key.startsWith(PREFIX)),
    [],
  );
  if (keys.length === 0) return [];
  const { mergeEntrySchema } = await import("@/lib/forms/local-progress");
  const entries = await Promise.all(
    keys.map(async (key) => {
      const puzzleId = key.slice(PREFIX.length);
      if (!mergeEntrySchema.shape.puzzleId.safeParse(puzzleId).success) {
        removeKey(key);
        return [];
      }
      const entry = await parseEntry(key);
      return entry ? [{ ...entry, puzzleId }] : [];
    }),
  );
  return entries.flat();
}

const UUID_KEY =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The stored puzzle ids with their start and completion times, by the cheap shape check only. */
export function readProgressSummary() {
  const keys = guarded(
    () =>
      Object.keys(localStorage).filter(
        (key) =>
          key.startsWith(PREFIX) && UUID_KEY.test(key.slice(PREFIX.length)),
      ),
    [],
  );
  return keys.flatMap((key) => {
    const entry = readEntry(key);
    return entry
      ? [
          {
            puzzleId: key.slice(PREFIX.length),
            startedAt: entry.startedAt,
            completedAt: entry.completedAt,
          },
        ]
      : [];
  });
}
