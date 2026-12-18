import { describe, expect, it } from "vitest";
import * as curated from "../../content/anagram/crossing-point";
import * as daily from "../../content/anagram/daily-anagram-2026-12-04";
import { answerSchema } from "@/puzzles/anagram/schema";
import { content as accusation } from "../../content/accusation/the-accusation";
import { CASE_CLOSED } from "@/lib/data/trail";
import { buildShare, buildTrailShare } from "./share-text";

const ORIGIN = "https://ludwigpuzzles.com";

function shared(
  meta: { slug: string; title: string; daily?: string },
  streak: number | null,
) {
  const { text, url } = buildShare(
    {
      title: meta.title,
      typeName: "Anagram",
      dailyDate: meta.daily ?? null,
      durationMs: 83_000,
      hints: 2,
      streak,
      to: `/puzzles/anagram/${meta.slug}`,
    },
    ORIGIN,
  );
  return `${text}\n${url}`;
}

function expectNoAnswer(share: string, content: Record<string, unknown>) {
  for (const field of Object.keys(answerSchema.shape)) {
    const value = String(content[field]);
    expect(value.length).toBeGreaterThan(0);
    expect(share.toLowerCase()).not.toContain(value.toLowerCase());
  }
}

describe("buildShare", () => {
  it("shares a daily signed in with its date, time, hints, streak and a share-daily link", () => {
    const share = shared(daily.meta, 5);
    expect(share).toBe(
      [
        "Daily Anagram, 4 December 2026",
        "Solved in 01:23",
        "2 hints used",
        "Streak: 5 days",
        `${ORIGIN}/go/share-daily?to=%2Fpuzzles%2Fanagram%2Fdaily-anagram-2026-12-04`,
      ].join("\n"),
    );
    expectNoAnswer(share, daily.content);
  });

  it("shares a daily signed out with no streak line", () => {
    const share = shared(daily.meta, null);
    expect(share).not.toContain("Streak");
    expect(share).toContain("/go/share-daily?to=");
    expectNoAnswer(share, daily.content);
  });

  it("shares a curated puzzle signed in by its name and a share-solve link", () => {
    const share = shared(curated.meta, 1);
    expect(share.split("\n")[0]).toBe("Crossing Point");
    expect(share).toContain("Streak: 1 day\n");
    expect(share).toContain(
      `${ORIGIN}/go/share-solve?to=%2Fpuzzles%2Fanagram%2Fcrossing-point`,
    );
    expectNoAnswer(share, curated.content);
  });

  it("shares a curated puzzle signed out", () => {
    const share = shared(curated.meta, null);
    expect(share).not.toContain("Streak");
    expectNoAnswer(share, curated.content);
  });

  it("says no hints when none were taken, and drops a leading The from a daily's kind", () => {
    const { text } = buildShare(
      {
        title: "Today's diagram",
        typeName: "The Gear Puzzle",
        dailyDate: "2026-12-11",
        durationMs: 5_000,
        hints: 0,
        streak: null,
        to: "/puzzles/gears/x",
      },
      ORIGIN,
    );
    expect(text).toBe("Daily Gear Puzzle, 11 December 2026\nSolved in 00:05\nNo hints");
  });
});

describe("buildTrailShare", () => {
  it("holds the title, that the case is closed and the step count, then the tagged link", () => {
    const { text, url } = buildTrailShare({ solved: 7, total: 7 }, ORIGIN);
    expect(text).toBe("The Snowed-In Case\nCase closed\n7 of 7 steps solved");
    expect(url).toBe(`${ORIGIN}/go/share-trail?to=%2Fsnowed-in`);
  });

  it("holds none of the facts, the closing text or the summing-up", () => {
    const { text, url } = buildTrailShare({ solved: 6, total: 7 }, ORIGIN);
    const share = `${text}\n${url}`;
    expect(share).toContain("6 of 7 steps solved");
    for (const secret of [
      CASE_CLOSED,
      accusation.summingUp,
      ...accusation.facts.map((fact) => fact.sentence),
      ...Object.values(accusation.options).flat(),
    ]) {
      expect(share).not.toContain(secret);
    }
  });
});
