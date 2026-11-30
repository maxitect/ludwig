import { describe, expect, it } from "vitest";
import {
  AIR_DATE,
  formatDay,
  isTeaserVisible,
  stepReleaseDate,
  SUSPECTS,
  TEASER_DATE,
} from "./trail";

describe("stepReleaseDate", () => {
  it("opens steps 1 to 7 on 19 to 25 December 2026", () => {
    expect(AIR_DATE).toBe("2026-12-25");
    expect([1, 2, 3, 4, 5, 6, 7].map((n) => stepReleaseDate(n))).toEqual([
      "2026-12-19",
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
    ]);
  });

  it("follows another air date across a month end", () => {
    expect(stepReleaseDate(1, "2026-12-31")).toBe("2026-12-25");
    expect(stepReleaseDate(1, "2027-01-03")).toBe("2026-12-28");
  });

  it("formats a day without the year", () => {
    expect(formatDay("2026-12-19")).toBe("19 December");
  });
});

describe("isTeaserVisible", () => {
  const justBefore = new Date("2026-12-04T23:59:59Z");
  const onTheDay = new Date("2026-12-05T00:00:00Z");

  it("hides the teaser on production before the teaser date", () => {
    expect(TEASER_DATE).toBe("2026-12-05");
    expect(isTeaserVisible("production", justBefore)).toBe(false);
  });

  it("shows it on production from the teaser date", () => {
    expect(isTeaserVisible("production", onTheDay)).toBe(true);
  });

  it("always shows it outside production", () => {
    expect(isTeaserVisible("preview", justBefore)).toBe(true);
    expect(isTeaserVisible("development", justBefore)).toBe(true);
    expect(isTeaserVisible(undefined, justBefore)).toBe(true);
  });

  it("follows a moved teaser date", () => {
    expect(isTeaserVisible("production", onTheDay, "2026-12-10")).toBe(false);
  });
});

describe("SUSPECTS", () => {
  it("is alphabetical by surname", () => {
    const surnames = SUSPECTS.map(({ name }) => name.split(" ").at(-1) ?? "");
    expect(surnames).toEqual(surnames.toSorted());
  });
});
