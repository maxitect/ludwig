import { describe, expect, it } from "vitest";
import { TRAIL_VOLUME } from "@/config/trail";
import { addDays, londonMidnight } from "@/utils/london-time";
import { weekly } from "../../content/weekly";

/** The span the schedule was rewritten over (T297). Fixed dates, so the test never depends on the calendar. */
const FIRST_WEEK = "2026-12-21";
const LAST_WEEK = "2027-03-29";

type Scheduled = (typeof weekly)[number];

const inSpan = weekly.filter(
  ({ weekStart }) => weekStart >= FIRST_WEEK && weekStart <= LAST_WEEK,
);
const refsOf = ({ first, second }: Scheduled) => [first, second];
const key = ({ type, slug }: Scheduled["first"]) => `${type}/${slug}`;

describe("the weekly schedule", () => {
  it("has every week from the first to the last", () => {
    expect(inSpan.map(({ weekStart }) => weekStart)).toEqual(
      Array.from({ length: 15 }, (_, i) => addDays(FIRST_WEEK, i * 7)),
    );
  });

  it("repeats no type within three weeks", () => {
    const repeats = inSpan.flatMap((week) => {
      const near = weekly
        .filter(
          ({ weekStart }) =>
            weekStart >= addDays(week.weekStart, -14) &&
            weekStart <= addDays(week.weekStart, 14),
        )
        .flatMap(refsOf);
      return refsOf(week)
        .filter(({ type }) => near.filter((ref) => ref.type === type).length > 1)
        .map((ref) => `${week.weekStart} ${key(ref)}`);
    });
    expect(repeats).toEqual([]);
  });

  it("schedules no puzzle twice", () => {
    const all = weekly.flatMap(refsOf).map(key);
    const repeats = inSpan
      .flatMap(refsOf)
      .map(key)
      .filter((ref) => all.indexOf(ref) !== all.lastIndexOf(ref));
    expect(repeats).toEqual([]);
  });

  it("schedules only puzzles that exist and are listed by their Monday", async () => {
    const unlisted = await Promise.all(
      inSpan.flatMap((week) =>
        refsOf(week).map(async ({ type, slug }) => {
          const { meta } = await import(`../../content/${type}/${slug}.ts`);
          const listed =
            meta.slug === slug &&
            !meta.hidden &&
            meta.volume !== TRAIL_VOLUME &&
            meta.publishedAt != null &&
            meta.publishedAt <= londonMidnight(week.weekStart);
          return listed ? null : `${week.weekStart} ${type}/${slug}`;
        }),
      ),
    );
    expect(unlisted.filter(Boolean)).toEqual([]);
  });
});
