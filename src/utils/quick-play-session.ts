import { QUICK_PLAY_MAX_IDS } from "@/config/quick-play";

const OFFERED_KEY = "ludwig:quick-play:offered";
const KIND_KEY = "ludwig:quick-play:kind";

function guarded<T>(access: () => T, fallback: T): T {
  try {
    return access();
  } catch {
    return fallback;
  }
}

/** The puzzle ids quick play offered in this sitting (this tab), oldest first, the newest kept when there are more than the action takes. */
export function readOfferedIds(): string[] {
  const raw = guarded(() => sessionStorage.getItem(OFFERED_KEY), null);
  try {
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed
          .filter((id): id is string => typeof id === "string")
          .slice(-QUICK_PLAY_MAX_IDS)
      : [];
  } catch {
    return [];
  }
}

/** The kind the player last pressed play on: a kind key, or "" for any puzzle. Null when none. */
export function readQuickPlayKind(): string | null {
  return guarded(() => sessionStorage.getItem(KIND_KEY), null);
}

export function recordOffered(puzzleId: string, kind: string) {
  guarded(() => {
    sessionStorage.setItem(
      OFFERED_KEY,
      JSON.stringify([...readOfferedIds(), puzzleId]),
    );
    sessionStorage.setItem(KIND_KEY, kind);
  }, undefined);
}
