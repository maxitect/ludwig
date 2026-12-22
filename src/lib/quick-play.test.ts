import { describe, expect, it } from "vitest";
import {
  pickQuickPlay,
  type QuickPlayCandidate,
  type QuickPlayInput,
} from "./quick-play";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-02T12:00:00Z");
const TODAY = "2026-12-02";

let counter = 0;
function puzzle(
  overrides: Partial<QuickPlayCandidate> & { slug: string },
): QuickPlayCandidate {
  counter += 1;
  return {
    id: `id-${overrides.slug}-${counter}`,
    typeKey: "crossword",
    difficulty: 1,
    volumePosition: null,
    volumeSort: null,
    dailyDate: null,
    ...overrides,
  };
}

function pick(input: Partial<QuickPlayInput> & { candidates: QuickPlayCandidate[] }) {
  return pickQuickPlay({
    solvedIds: new Set(),
    unfinished: [],
    offeredIds: [],
    today: TODAY,
    now: NOW,
    random: () => 0,
    ...input,
  });
}

const slugOf = (result: ReturnType<typeof pick>) =>
  result.status === "pick" ? result.puzzle.slug : result.status;

describe("pickQuickPlay", () => {
  it("resumes an unfinished puzzle touched within 7 days ahead of a new pick", () => {
    const a = puzzle({ slug: "a" });
    const b = puzzle({ slug: "b", difficulty: 3 });
    const result = pick({
      candidates: [a, b],
      unfinished: [{ puzzleId: b.id, touchedAt: NOW - 6 * DAY }],
    });
    expect(slugOf(result)).toBe("b");
    expect(result).toMatchObject({ resumed: true });
  });

  it("does not resume an unfinished attempt older than 7 days", () => {
    const a = puzzle({ slug: "a" });
    const b = puzzle({ slug: "b", difficulty: 3 });
    const result = pick({
      candidates: [a, b],
      unfinished: [{ puzzleId: b.id, touchedAt: NOW - 8 * DAY }],
    });
    expect(slugOf(result)).toBe("a");
  });

  it("offers the kind's daily of today before choosing a type, when the kind asks for it", () => {
    const library = puzzle({ slug: "library", typeKey: "caesar" });
    const todays = puzzle({ slug: "today", typeKey: "keyword", dailyDate: TODAY });
    const candidates = [library, todays];
    expect(slugOf(pick({ candidates, dailyFirst: true, random: () => 0 }))).toBe("today");
    expect(slugOf(pick({ candidates, random: () => 0 }))).toBe("library");
    expect(slugOf(pick({ candidates, dailyFirst: true, solvedIds: new Set([todays.id]) }))).toBe("library");
  });

  it("never returns a solved puzzle, even a resumable one", () => {
    const a = puzzle({ slug: "a" });
    const b = puzzle({ slug: "b" });
    const result = pick({
      candidates: [a, b],
      solvedIds: new Set([a.id]),
      unfinished: [{ puzzleId: a.id, touchedAt: NOW }],
    });
    expect(slugOf(result)).toBe("b");
  });

  it("avoids the type offered last when another type has an unsolved puzzle", () => {
    const a = puzzle({ slug: "a", typeKey: "anagram" });
    const l = puzzle({ slug: "l", typeKey: "word-ladder" });
    const lastOffered = puzzle({ slug: "o", typeKey: "anagram" });
    const result = pick({
      candidates: [a, l, lastOffered],
      offeredIds: [lastOffered.id],
      random: () => 0,
    });
    expect(slugOf(result)).toBe("l");
  });

  it("offers today's unsolved daily first within its type", () => {
    const curated = puzzle({ slug: "curated" });
    const daily = puzzle({ slug: "today", dailyDate: TODAY, difficulty: 5 });
    expect(slugOf(pick({ candidates: [curated, daily] }))).toBe("today");
  });

  it("picks the difficulty nearest the median of the player's solves", () => {
    const solved = [2, 4, 4].map((difficulty, i) =>
      puzzle({ slug: `s${i}`, difficulty }),
    );
    const options = [1, 3, 4, 5].map((difficulty) =>
      puzzle({ slug: `d${difficulty}`, difficulty }),
    );
    const result = pick({
      candidates: [...solved, ...options],
      solvedIds: new Set(solved.map(({ id }) => id)),
    });
    expect(slugOf(result)).toBe("d4");
  });

  it("starts a player with no solves at difficulty 1", () => {
    const candidates = [3, 1, 2].map((difficulty) =>
      puzzle({ slug: `d${difficulty}`, difficulty }),
    );
    expect(slugOf(pick({ candidates }))).toBe("d1");
  });

  it("breaks a difficulty tie by authored volume order", () => {
    const later = puzzle({ slug: "aaa", volumeSort: 2, volumePosition: 1 });
    const second = puzzle({ slug: "zzz", volumeSort: 1, volumePosition: 2 });
    const first = puzzle({ slug: "mmm", volumeSort: 1, volumePosition: 1 });
    expect(slugOf(pick({ candidates: [later, second, first] }))).toBe("mmm");
  });

  it("offers an earlier daily, newest first, only when the type has no unsolved curated puzzle", () => {
    const older = puzzle({ slug: "older", dailyDate: "2026-11-01" });
    const newer = puzzle({ slug: "newer", dailyDate: "2026-11-20" });
    const curated = puzzle({ slug: "curated", difficulty: 5 });
    expect(slugOf(pick({ candidates: [older, newer, curated] }))).toBe(
      "curated",
    );
    expect(
      slugOf(
        pick({
          candidates: [older, newer, curated],
          solvedIds: new Set([curated.id]),
        }),
      ),
    ).toBe("newer");
  });

  it("skips an offered puzzle while another remains, and returns it when it is the only one", () => {
    const a = puzzle({ slug: "a" });
    const b = puzzle({ slug: "b", difficulty: 2 });
    expect(slugOf(pick({ candidates: [a, b], offeredIds: [a.id] }))).toBe("b");
    expect(slugOf(pick({ candidates: [a], offeredIds: [a.id] }))).toBe("a");
  });

  it("never offers a daily dated after today", () => {
    const future = puzzle({ slug: "future", dailyDate: "2026-12-03" });
    expect(pick({ candidates: [future] }).status).toBe("finished");
  });

  it("returns finished for an empty pool or when everything is solved", () => {
    const a = puzzle({ slug: "a" });
    expect(pick({ candidates: [] }).status).toBe("finished");
    expect(
      pick({ candidates: [a], solvedIds: new Set([a.id]) }).status,
    ).toBe("finished");
  });
});
