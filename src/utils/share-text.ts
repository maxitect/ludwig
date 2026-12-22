import { SNOWED_IN_TITLE } from "@/config/trail";
import { cipherDailyTypes } from "@/config/daily-types";
import { goPath } from "@/config/go-tags";
import { formatDuration } from "@/utils/format-duration";

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

type ShareInput = {
  title: string;
  typeName: string;
  typeKey: string;
  /** The London date of a daily puzzle (`YYYY-MM-DD`); null for any other puzzle. */
  dailyDate: string | null;
  durationMs: number;
  /** Null when they could not be read, so no hints line is claimed. */
  hints: number | null;
  /** The current streak in days, signed in only. */
  streak: number | null;
  /** The same-origin path the shared link leads to. */
  to: string;
};

/** A spoiler-free share: one fact per line, then a tagged link. Nothing the player typed or the answer. */
export function buildShare(input: ShareInput, origin: string) {
  const kind = cipherDailyTypes.some((key) => key === input.typeKey) ? "cipher" : input.typeName.replace(/^The /, "");
  const lines = [
    input.dailyDate
      ? `Daily ${kind}, ${dayFormat.format(new Date(`${input.dailyDate}T00:00:00Z`))}`
      : input.title,
    `Solved in ${formatDuration(input.durationMs)}`,
  ];
  if (input.hints !== null) {
    lines.push(
      input.hints === 0
        ? "No hints"
        : `${input.hints} ${input.hints === 1 ? "hint" : "hints"} used`,
    );
  }
  if (input.streak !== null) {
    lines.push(`Streak: ${input.streak} ${input.streak === 1 ? "day" : "days"}`);
  }
  const url = new URL(
    goPath(input.dailyDate ? "share-daily" : "share-solve", input.to),
    origin,
  ).href;
  return { text: lines.join("\n"), url };
}

/**
 * The share of a closed Snowed-In case: its title, that it is closed and the steps solved, then a tagged link
 * to the landing. Built from the step counts alone, so no fact, closing text or answer can reach it.
 */
export function buildTrailShare(
  input: { solved: number; total: number },
  origin: string,
) {
  const lines = [
    SNOWED_IN_TITLE,
    "Case closed",
    `${input.solved} of ${input.total} steps solved`,
  ];
  const url = new URL(goPath("share-trail", "/snowed-in"), origin).href;
  return { text: lines.join("\n"), url };
}
