import { cipherDailyTypes } from "./daily-types";

export const QUICK_PLAY_KINDS = [
  {
    key: "crossword",
    label: "Crossword",
    another: "Another crossword puzzle",
    typeKeys: ["crossword"],
  },
  {
    key: "sudoku",
    label: "Sudoku",
    another: "Another sudoku puzzle",
    typeKeys: ["sudoku"],
  },
  {
    key: "word-games",
    label: "Word games",
    another: "Another word game",
    typeKeys: ["anagram", "word-ladder", "word-search", "word-wheel", "acrostic"],
  },
  {
    key: "chess",
    label: "Chess",
    another: "Another chess puzzle",
    typeKeys: ["reverse-chess", "chess-problem"],
  },
  {
    key: "gears",
    label: "Gears",
    another: "Another gear puzzle",
    typeKeys: ["gears", "gear-train"],
  },
  {
    key: "cipher",
    label: "Daily cipher",
    another: "Another cipher puzzle",
    typeKeys: cipherDailyTypes,
    /** Today's daily comes before a type is chosen, so the kind opens on it whichever of its types it is. */
    dailyFirst: true,
  },
] as const;

/** How long a pick may take before the page stops waiting and offers a retry. */
export const PICK_TIMEOUT_MS = 8000;

/** An unfinished puzzle untouched for longer than this is treated as abandoned. */
export const RESUME_WINDOW_DAYS = 7;

/** The difficulty a player with no solves in the kind starts at. */
export const COLD_START_DIFFICULTY = 1;

/** The most ids the client may send for each of solved, resumable and offered puzzles. */
export const QUICK_PLAY_MAX_IDS = 500;

export type QuickPlayKind = {
  key: string;
  label: string;
  typeKeys: readonly string[] | null;
  dailyFirst?: boolean;
};

export const ANY_KIND: QuickPlayKind = {
  key: "",
  label: "Any puzzle",
  typeKeys: null,
};

/** A named kind first, then any registered type key. No parameter means every type. Null when neither matches. */
export function resolveKind(
  param: string | undefined,
  registeredTypeKeys: readonly string[],
): QuickPlayKind | null {
  if (param === undefined) return ANY_KIND;
  const named = QUICK_PLAY_KINDS.find(({ key }) => key === param);
  if (named) return named;
  if (!registeredTypeKeys.includes(param)) return null;
  const words = param.replaceAll("-", " ");
  return {
    key: param,
    label: words.charAt(0).toUpperCase() + words.slice(1),
    typeKeys: [param],
  };
}

/**
 * The solved footer's "Another ..." link: the kind the player arrived through when this type belongs to it, else the
 * cipher kind for a daily cipher, which is one kind over three types, else the type itself.
 */
export function anotherPuzzleLink(
  typeKey: string,
  arrivedThrough: string | null,
  daily = false,
): { href: string; label: string } {
  if (arrivedThrough === ANY_KIND.key) {
    return { href: "/play", label: "Another puzzle" };
  }
  const kind = QUICK_PLAY_KINDS.find(({ key }) => key === arrivedThrough);
  const own =
    kind && kind.typeKeys.some((key) => key === typeKey)
      ? kind
      : daily
        ? QUICK_PLAY_KINDS.find((named) => "dailyFirst" in named && named.typeKeys.some((key) => key === typeKey))
        : undefined;
  if (own) return { href: `/play/${own.key}`, label: own.another };
  return {
    href: `/play/${typeKey}`,
    label: `Another ${typeKey.replaceAll("-", " ")} puzzle`,
  };
}

/** The Collection page nearest a kind: its own type's page when it has one, else the whole Collection. */
export function kindCollectionHref(kind: string | undefined): string {
  if (kind === undefined) return "/puzzles";
  const named = QUICK_PLAY_KINDS.find(({ key }) => key === kind);
  if (!named) return `/puzzles/${kind}`;
  const typeKeys: readonly string[] = named.typeKeys;
  if (typeKeys.includes(kind)) return `/puzzles/${kind}`;
  return typeKeys.length === 1 ? `/puzzles/${typeKeys[0]}` : "/puzzles";
}
