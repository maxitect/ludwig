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
  const lines = [
    input.dailyDate
      ? `Daily ${input.typeName.replace(/^The /, "")}, ${dayFormat.format(new Date(`${input.dailyDate}T00:00:00Z`))}`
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
