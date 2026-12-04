import { z } from "zod";

/** Christmas on the Desk: 1 December to Twelfth Night, inclusive, by London's date (`MM-DD`). */
export const CHRISTMAS = { from: "12-01", to: "01-06" } as const;

/** `DESK_SEASON`: turns the Desk's dressing on or off outside production. */
export const deskSeasonSchema = z.enum(["christmas", "none"]);

/** Whether `today` (`YYYY-MM-DD`, London) falls in `CHRISTMAS`, a window that wraps the year. */
export function isChristmas(today: string) {
  const day = today.slice(5);
  return CHRISTMAS.from <= CHRISTMAS.to
    ? day >= CHRISTMAS.from && day <= CHRISTMAS.to
    : day >= CHRISTMAS.from || day <= CHRISTMAS.to;
}

/** The Desk's dressing for `today`: `override` decides it outside production, the date everywhere else. */
export function deskSeason(
  today: string,
  override: z.infer<typeof deskSeasonSchema> | undefined,
  vercelEnv: string | undefined,
) {
  const christmas =
    override && vercelEnv !== "production" ? override === "christmas" : isChristmas(today);
  return christmas ? ("christmas" as const) : null;
}

export type DeskSeason = ReturnType<typeof deskSeason>;
