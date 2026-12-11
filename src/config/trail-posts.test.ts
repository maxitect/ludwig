import { describe, expect, it } from "vitest";
import { GO_TAGS } from "@/config/go-tags";
import { AIR_DATE } from "@/config/trail";
import { addDays, londonDate } from "@/utils/london-time";
import {
  dueTrailPosts,
  HAND_POSTED_COMMUNITIES,
  handPostedCopy,
  TRAIL_POST_CARD,
  TRAIL_POST_HASHTAGS,
  trailOccasion,
  trailPosts,
} from "./trail-posts";

const MORNING = "T08:00:00Z";
const EVENING = "T17:00:00Z";

/** For each day from the day before step 1 to the day after the air date: the markers due at the 08:00 and 17:00 UTC runs. */
function schedule(airDate: string, from: string, to: string) {
  const rows: [string, string[], string[]][] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const due = (time: string, run: "morning" | "evening") =>
      dueTrailPosts(londonDate(new Date(`${day}${time}`)), run, airDate).map(
        ({ marker }) => marker,
      );
    rows.push([day, due(MORNING, "morning"), due(EVENING, "evening")]);
  }
  return rows;
}

describe("trail post schedule", () => {
  it("follows the real air date, 20 to 26 December 2026", () => {
    expect(AIR_DATE).toBe("2026-12-26");
    expect(schedule(AIR_DATE, "2026-12-19", "2026-12-27")).toEqual([
      ["2026-12-19", [], []],
      ["2026-12-20", ["Clue 1 of 7"], ["Clue 1 of 7"]],
      ["2026-12-21", ["Clue 2 of 7"], ["Clue 2 of 7"]],
      ["2026-12-22", ["Clue 3 of 7"], ["Clue 3 of 7"]],
      ["2026-12-23", ["Clue 4 of 7"], ["Clue 4 of 7"]],
      ["2026-12-24", ["Clue 5 of 7"], ["Clue 5 of 7"]],
      ["2026-12-25", ["Clue 6 of 7"], ["Clue 6 of 7"]],
      [
        "2026-12-26",
        ["Clue 7 of 7"],
        ["Clue 7 of 7", "Tonight at 9pm on BBC One"],
      ],
      ["2026-12-27", [], []],
    ]);
  });

  it("follows a shifted air date across the year end", () => {
    expect(schedule("2027-01-03", "2026-12-27", "2027-01-04")).toEqual([
      ["2026-12-27", [], []],
      ["2026-12-28", ["Clue 1 of 7"], ["Clue 1 of 7"]],
      ["2026-12-29", ["Clue 2 of 7"], ["Clue 2 of 7"]],
      ["2026-12-30", ["Clue 3 of 7"], ["Clue 3 of 7"]],
      ["2026-12-31", ["Clue 4 of 7"], ["Clue 4 of 7"]],
      ["2027-01-01", ["Clue 5 of 7"], ["Clue 5 of 7"]],
      ["2027-01-02", ["Clue 6 of 7"], ["Clue 6 of 7"]],
      [
        "2027-01-03",
        ["Clue 7 of 7"],
        ["Clue 7 of 7", "Tonight at 9pm on BBC One"],
      ],
      ["2027-01-04", [], []],
    ]);
  });

  it("emails the owner on step 1's day and the air date only", () => {
    expect(trailOccasion("2026-12-19", AIR_DATE)).toBeNull();
    expect(trailOccasion("2026-12-20", AIR_DATE)).toBe("opening");
    expect(trailOccasion("2026-12-23", AIR_DATE)).toBeNull();
    expect(trailOccasion("2026-12-26", AIR_DATE)).toBe("airing");
    expect(trailOccasion("2026-12-27", AIR_DATE)).toBeNull();
  });
});

describe("trail post copy", () => {
  const texts = trailPosts(AIR_DATE).map((post) => post.text("The Title"));

  it("says unofficial, carries the hashtags and fits a Bluesky post", () => {
    for (const text of texts) {
      expect(text).toContain("unofficial fan site");
      for (const tag of TRAIL_POST_HASHTAGS) expect(text).toContain(tag);
      expect([...new Intl.Segmenter().segment(text)].length).toBeLessThan(300);
      expect(text).not.toMatch(/@\w/);
    }
  });

  it("opens each post with its own marker", () => {
    const posts = trailPosts(AIR_DATE);
    expect(new Set(posts.map(({ marker }) => marker)).size).toBe(posts.length);
    for (const post of posts) {
      expect(post.text("The Title").startsWith(post.marker)).toBe(true);
    }
  });

  it("links the card to /snowed-in through the bsky-trail tag", () => {
    expect(TRAIL_POST_CARD.uri).toBe(
      "https://ludwigpuzzles.com/go/bsky-trail?to=%2Fsnowed-in",
    );
  });

  it("gives every hand-posted community its own known tag and an unofficial body", () => {
    for (const { tag } of HAND_POSTED_COMMUNITIES) {
      expect(GO_TAGS).toContain(tag);
    }
    for (const occasion of ["opening", "airing"] as const) {
      const copy = handPostedCopy(occasion);
      expect(new Set(copy.map(({ link }) => link)).size).toBe(copy.length);
      for (const { body, link } of copy) {
        expect(body).toContain(link);
        expect(link).toContain("/go/");
        expect(body).toContain("unofficial fan site");
      }
    }
  });
});
