import { addDays, londonMidnight } from "@/utils/london-time";

/** Tentative until the BBC confirms the broadcast date. Every release date in the trail follows from it. */
export const AIR_DATE = "2026-12-25";

/** The day the teaser becomes public on production; previews and development always show it. */
export const TEASER_DATE = "2026-12-05";

export const TRAIL_STEPS = 7;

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
export function stepReleaseDate(step: number, airDate = AIR_DATE) {
  return addDays(airDate, step - TRAIL_STEPS);
}

/** A `YYYY-MM-DD` as "19 December". */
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
    ledger:
      "Cut out of his father's firm. They quarrelled at dinner; the obvious suspect",
  },
] as const;

export const PREMISE = [
  "Christmas Eve at the Hollin Moor Hotel, where John “Ludwig” Taylor is a guest, and the roads are shut by snow, so nobody can leave and no police can arrive.",
  "Mrs Verity Quill, a moneylender, takes Room 12 every Christmas, because Christmas is when she collects. On Christmas morning she does not come down, and when the door is forced she is dead.",
  "The key is on the dresser, inside the locked room.",
] as const;
