import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseLine, closeLine, markSeen, NO_PROMPTS, readPromptState, solvedTriggers, type PromptState } from "./prompts";

const TODAY = "2026-11-10";
const now = new Date("2026-11-10T12:00:00Z");
const day = (date: string) => new Date(`${date}T12:00:00Z`).getTime();
const state = (over: Partial<PromptState> = {}): PromptState => ({ ...NO_PROMPTS, ...over });
const choose = (
  eligible: Parameters<typeof chooseLine>[0]["eligible"],
  over: Partial<PromptState> = {},
  installLineDate?: string,
) => chooseLine({ eligible, state: state(over), today: TODAY, installLineDate });

describe("chooseLine", () => {
  it("shows one line, the first by priority whatever order the triggers came in", () => {
    expect(choose(["solves", "install", "streak", "daily_email"])).toBe("streak");
    expect(choose(["install"])).toBe("install");
    expect(choose([])).toBeNull();
  });

  it("introduces at most one new line a day", () => {
    expect(choose(["solves"], { seen: { daily_email: TODAY } })).toBeNull();
    expect(choose(["solves"], { seen: { daily_email: "2026-11-09" } })).toBe("solves");
  });

  it("counts the install offer as the day's new line", () => {
    expect(choose(["solves"], {}, TODAY)).toBeNull();
    expect(choose(["solves"], {}, "2026-11-09")).toBe("solves");
  });

  it("brings an already seen line back on a day with no room for a new one", () => {
    expect(choose(["streak", "daily_email"], { seen: { daily_email: TODAY } })).toBe("daily_email");
  });

  it("prefers a new line to a seen one on a later day, so each gets its turn", () => {
    expect(choose(["daily_email", "solves"], { seen: { daily_email: "2026-11-09" } })).toBe("solves");
  });

  it("never returns a closed line", () => {
    expect(choose(["streak"], { closed: ["streak"], seen: { streak: "2026-11-09" } })).toBeNull();
    expect(choose(["streak", "solves"], { closed: ["streak"] })).toBe("solves");
  });
});

describe("solvedTriggers", () => {
  const solved = (puzzleId: string, date: string, begun = date) => ({
    puzzleId,
    startedAt: day(begun),
    completedAt: day(date),
  });
  const triggers = (over: Partial<Parameters<typeof solvedTriggers>[0]>) =>
    solvedTriggers({
      signedIn: false,
      daily: false,
      wantsEmail: false,
      puzzleId: "a",
      progress: [solved("a", TODAY)],
      now,
      ...over,
    });

  it("asks a signed-out player to sign up from the third solve, not before", () => {
    const two = [solved("a", TODAY), solved("b", TODAY)];
    expect(triggers({ progress: two })).toEqual([]);
    expect(triggers({ progress: [...two, solved("c", TODAY)] })).toEqual(["solves"]);
  });

  it("offers the morning email on a daily only", () => {
    expect(triggers({ daily: true })).toEqual(["daily_email"]);
    expect(triggers({ daily: false })).toEqual([]);
  });

  it("asks about the streak from two days running, on a daily", () => {
    const progress = [solved("b", "2026-11-09"), solved("a", TODAY)];
    expect(triggers({ progress, daily: true })).toEqual(["streak", "daily_email"]);
    expect(triggers({ progress, daily: false })).toEqual([]);
  });

  it("notes a puzzle begun two days ago or more", () => {
    expect(triggers({ progress: [solved("a", TODAY, "2026-11-08")] })).toEqual(["resume"]);
    expect(triggers({ progress: [solved("a", TODAY, "2026-11-09")] })).toEqual([]);
  });

  it("gives a signed-in player only the email line, on a daily, while the email is off", () => {
    const progress = [solved("a", "2026-11-08"), solved("b", "2026-11-09"), solved("c", TODAY)];
    expect(triggers({ signedIn: true, daily: true, wantsEmail: true, progress })).toEqual(["account_email"]);
    expect(triggers({ signedIn: true, daily: true, wantsEmail: false, progress })).toEqual([]);
    expect(triggers({ signedIn: true, daily: false, wantsEmail: true, progress })).toEqual([]);
  });
});

describe("readPromptState", () => {
  const storage = (over: Partial<Storage> = {}) => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
      ...over,
    });
    return values;
  };
  afterEach(() => vi.unstubAllGlobals());

  it("remembers what was seen and closed, and keeps nothing until a line shows", () => {
    const values = storage();
    expect(readPromptState()).toEqual(NO_PROMPTS);
    expect(values.size).toBe(0);
    markSeen("streak", now);
    closeLine("solves");
    expect(readPromptState()).toEqual({ seen: { streak: TODAY }, closed: ["solves"] });
  });

  it("asks nothing where a no could not be kept: storage that cannot be read, or not written", () => {
    const refuse = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    storage({ getItem: refuse });
    expect(readPromptState()).toBeNull();
    storage({ setItem: refuse });
    expect(readPromptState()).toBeNull();
  });
});
