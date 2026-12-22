// T311: throwaway change to check the essentials tier.
import { z } from "zod";
import { NEW_WINDOW_DAYS } from "@/config/new-puzzles";
import { addDays, londonMidnight } from "@/utils/london-time";

/** The special airs at 9pm on this day (Boxing Day 2026). Every release date in the trail follows from it. */
export const AIR_DATE = "2026-12-26";

/** The day the teaser becomes public on production; previews and development always show it. */
export const TEASER_DATE = "2026-12-05";

export const TRAIL_STEPS = 7;

/** `/snowed-in`'s title and description, for its metadata and for the link card of the trail's posts. */
export const SNOWED_IN_TITLE = "The Snowed-In Case";
export const SNOWED_IN_DESCRIPTION =
  "A free Christmas mystery in seven puzzles for fans of Ludwig, playable now. A snowbound hotel and six suspects, in an original story on an unofficial fan site.";

/** Slug of the volume the trail's puzzles belong to; a step's `volume_position` is its number. */
export const TRAIL_VOLUME = "the-snowed-in-case";

export const airDateSchema = z.iso.date();

/** `TRAIL_AIR_DATE` when set, so a preview can open the whole trail with a past date; otherwise `AIR_DATE`. A malformed value throws. */
export function currentAirDate(
  source: Record<string, string | undefined> = process.env,
) {
  const override = source.TRAIL_AIR_DATE;
  return override ? airDateSchema.parse(override) : AIR_DATE;
}

/** The reminder form's limits: submissions per client per 15 minutes, and confirmation emails per address per day. */
export const TRAIL_IP_LIMIT = { windowSeconds: 15 * 60, max: 5 };
export const TRAIL_ADDRESS_LIMIT = { windowSeconds: 24 * 60 * 60, max: 1 };
export const TRAIL_LIMIT_PREFIX = "trail-reminder:";

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** The `YYYY-MM-DD` on which step `step` (1 to `TRAIL_STEPS`) opens: the last step on the air date, each earlier one a day before the next. */
export function stepReleaseDate(step: number, airDate = currentAirDate()) {
  return addDays(airDate, step - TRAIL_STEPS);
}

/** The instant step `step` is published, for a trail content file's `publishedAt`. */
export function stepPublishedAt(step: number, airDate = currentAirDate()) {
  return londonMidnight(stepReleaseDate(step, airDate));
}

/** A `YYYY-MM-DD` as "20 December". */
export function formatDay(date: string) {
  return dayFormat.format(new Date(`${date}T00:00:00Z`));
}

/** Production shows the teaser from London midnight on `teaserDate`; every other environment always shows it. */
export function isTeaserVisible(
  vercelEnv: string | undefined,
  now: Date,
  teaserDate = TEASER_DATE,
) {
  return vercelEnv !== "production" || now >= londonMidnight(teaserDate);
}

/** The home and Desk cards stay for the New window after the air date; `today` is London's `YYYY-MM-DD`. */
export function isCardWindowOver(today: string, airDate = currentAirDate()) {
  return today > addDays(airDate, NEW_WINDOW_DAYS);
}

/** Mrs Quill's ledger as the teaser shows it: alphabetical by surname, each line as the plot gives it. */
export const SUSPECTS = [
  {
    name: "Ines Bell",
    role: "Chambermaid",
    ledger: "A month's wages stopped over a brooch that was never missing",
  },
  {
    name: "Tobias Crane",
    role: "Night porter, the last to see her alive",
    ledger: "A card debt she bought for half its value and charged in full",
  },
  {
    name: "Colonel Aubrey Finch",
    role: "Guest, with his arm in a sling",
    ledger:
      "Borrowed against his pension. She was calling it in on Christmas Day",
  },
  {
    name: "Dr Nell Maddox",
    role: "Mrs Quill's physician and travelling companion",
    ledger: "No sum. One line: “Marrable. Certificate.”",
  },
  {
    name: "Hester Pym",
    role: "Housekeeper, holds the pass key",
    ledger: "The hotel's mortgage. Mrs Quill meant to foreclose at New Year",
  },
  {
    name: "Jasper Thorne",
    role: "Guest; Marrable's son",
    ledger: "Cut out of his father's firm. They quarrelled at dinner",
  },
] as const;

/** What a player reads before a step, by puzzle slug. The rota's lead-in adds to its own `brief`; the other five types have no lead-in field. */
export const LEAD_INS: Readonly<Record<string, string>> = {
  "the-guest-register":
    "The register for Christmas Eve. The manager says Mrs Pym starts every line with a letter of her own housekeeping note, so that the desk can read it at a glance. Read it.",
  "the-note-under-the-door":
    "A folded note was under John's door on Christmas morning. It is in Mrs Quill's hand and in a shift cipher. It was not meant for him.",
  "room-12-3d":
    "Room 12 as the night porter last saw it at ten, and as it was found on Christmas morning. Find what changed.",
  "the-hall-clock":
    "The hall clock is the hotel's pride. The manager says it used to work the old service lift as well, through a train of wheels in the wall, and that nobody has tried it in years. The clock's wheel is the driver and the lift's drum is the target. Connect them.",
  "the-lounge-game":
    "Thorne and the Colonel played on in the lounge after the carols and say they stopped at midnight. Asked apart, each says Black's last move was a capture. The board has not been touched. Find the last move.",
  "the-night-rota":
    "Every one of the night staff says the changes were Mrs Quill's wish, and each says somebody else asked first. The rota was pinned up that morning and the night book kept the rest. Put them back where they were meant to stand, and see who started it.",
};

/** True for the six trail steps that have a lead-in, so a solver can word its fixed copy for the hotel. */
export function isTrailStep(slug: string) {
  return Object.hasOwn(LEAD_INS, slug);
}

export const PREMISE = [
  "Christmas Eve at the Hollin Moor Hotel, where John “Ludwig” Taylor is a guest, and the roads are shut by snow, so nobody can leave and no police can arrive.",
  "Mrs Verity Quill, a moneylender, takes Room 12 every Christmas, because Christmas is when she collects. On Christmas morning she does not come down, and when the door is forced she is dead.",
  "The key is on the dresser, inside the locked room.",
] as const;
