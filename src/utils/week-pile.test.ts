import { describe, expect, it } from "vitest";
import { MAX_SHEETS } from "@/components/desk/desk-scene/model";
import { addDays, londonMidnight } from "@/utils/london-time";
import { weekPile } from "./week-pile";

const MONDAY = "2001-03-05";
const THURSDAY = "2001-03-08";
const SUNDAY = "2001-03-11";

const puzzle = (id: string, title = id, publishedAt = londonMidnight(MONDAY)) => ({
  id,
  typeKey: "sudoku",
  slug: id,
  title,
  difficulty: 2,
  type: { name: "Sudoku" },
  publishedAt,
  volumePosition: null,
  volume: null,
  daily: null,
  gearDaily: null,
});

/** `perDay` dailies for each day from Monday to `today`, newest day first, as `getWeekReleases` returns them. */
const daysTo = (today: string, perDay = 3) =>
  Array.from({ length: 7 }, (_, i) => addDays(today, -i))
    .filter((date) => date >= MONDAY)
    .map((date) => ({
      date,
      puzzles: Array.from({ length: perDay }, (_, i) => ({ ...puzzle(`${date}-${i}`), date })),
    }));

const pair = [puzzle("pair-1"), puzzle("pair-2")];
const pile = (
  today: string,
  { added = [puzzle("new-1")], days = daysTo(today), inToday = [] as string[], solved = [] as string[] } = {},
) => weekPile(pair, { added, days }, { today, weekStart: MONDAY, inToday: new Set(inToday), solved: new Set(solved) });
const ids = (rows: { id: string }[]) => rows.map(({ id }) => id);

describe("weekPile", () => {
  it("is the pair and anything new on a Monday, never today's dailies", () => {
    expect(ids(pile(MONDAY))).toEqual(["pair-1", "pair-2", "new-1"]);
  });

  it("adds the unsolved earlier dailies, newest day first, on a Thursday", () => {
    const rows = pile(THURSDAY, { solved: ["pair-1", "2001-03-07-1", "2001-03-06-0", "2001-03-05-2"] });
    expect(ids(rows)).toEqual([
      "pair-1",
      "pair-2",
      "new-1",
      "2001-03-07-0",
      "2001-03-07-2",
      "2001-03-06-1",
      "2001-03-06-2",
      "2001-03-05-0",
      "2001-03-05-1",
    ]);
    expect(rows.map(({ solved }) => solved)).toEqual([true, false, false, false, false, false, false, false, false]);
  });

  it("stops at the most sheets a pile draws on a Sunday, keeping the pair and the new puzzles", () => {
    const rows = pile(SUNDAY, { days: daysTo(SUNDAY, 10), solved: ["2001-03-10-0"] });
    expect(rows).toHaveLength(MAX_SHEETS);
    expect(ids(rows).slice(0, 4)).toEqual(["pair-1", "pair-2", "new-1", "2001-03-10-1"]);
    expect(ids(rows).filter((id) => id.startsWith(SUNDAY))).toEqual([]);
  });

  it("lists a puzzle once: a pair puzzle that is also new, or also an earlier daily", () => {
    const rows = pile(THURSDAY, {
      added: [puzzle("pair-2"), puzzle("new-1")],
      days: [{ date: MONDAY, puzzles: [{ ...puzzle("pair-1"), date: MONDAY }] }],
    });
    expect(ids(rows)).toEqual(["pair-1", "pair-2", "new-1"]);
  });

  it("leaves a pair puzzle that is also today's daily to the Today pile", () => {
    expect(ids(pile(MONDAY, { inToday: ["pair-1"] }))).toEqual(["pair-2", "new-1"]);
  });

  it("drops last week's releases from a list cached before Monday", () => {
    const stale = londonMidnight(addDays(MONDAY, -2));
    const rows = pile(MONDAY, {
      added: [puzzle("old", "old", stale)],
      days: [{ date: addDays(MONDAY, -1), puzzles: [{ ...puzzle("last-sunday"), date: addDays(MONDAY, -1) }] }],
    });
    expect(ids(rows)).toEqual(["pair-1", "pair-2"]);
  });

  it("names an earlier daily's day unless its title carries the date", () => {
    const titles = ["Long Neck", "Daily 2001-03-05", "Daily cipher, 5 March", "Daily Diagram 2001-03-05"];
    const rows = pile(THURSDAY, {
      added: [],
      days: [{ date: MONDAY, puzzles: titles.map((title) => ({ ...puzzle(title, title), date: MONDAY })) }],
    });
    expect(rows.map(({ day }) => day)).toEqual([null, null, "Mon 5 Mar", null, null, null]);
  });
});
