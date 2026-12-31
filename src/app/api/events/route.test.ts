import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({
  env: { BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-1234" },
}));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn(), flush: vi.fn() }));
const recordEvent = vi.hoisted(() => vi.fn());
const recordJourney = vi.hoisted(() => vi.fn());
const takeRateLimit = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/analytics", () => ({ recordEvent, recordJourney }));
vi.mock("@/lib/data/rate-limit", () => ({ takeRateLimit }));

const { POST } = await import("./route");

const BROWSER =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const puzzleId = "6f1d1b64-4a7c-4a53-9c0e-0d0b6a5a1f10";

const call = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://localhost:3000/api/events", {
      method: "POST",
      headers: { "user-agent": BROWSER, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  recordEvent.mockReset().mockResolvedValue(true);
  recordJourney.mockReset().mockResolvedValue(true);
  takeRateLimit.mockReset().mockResolvedValue(true);
});

describe("POST /api/events", () => {
  it("answers 503 during an outage, so the client keeps the event", async () => {
    takeRateLimit.mockRejectedValue(Object.assign(new Error("made up"), { code: "53000" }));
    expect((await call({ kind: "puzzle_solved", puzzleId })).status).toBe(503);
  });

  it("throws any other failure", async () => {
    takeRateLimit.mockRejectedValue(new TypeError("made up"));
    await expect(call({ kind: "puzzle_solved", puzzleId })).rejects.toThrow("made up");
  });

  it("stores a puzzle event with the country, device and no address", async () => {
    const response = await call(
      { kind: "puzzle_solved", puzzleId },
      { "x-vercel-ip-country": "GB", "x-forwarded-for": "203.0.113.9" },
    );
    expect(response.status).toBe(204);
    expect(recordEvent).toHaveBeenCalledWith({
      kindKey: "puzzle_solved",
      puzzleId,
      visitorId: null,
      signedIn: false,
      country: "GB",
      deviceType: "desktop",
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      standalone: false,
    });
    expect(JSON.stringify(recordEvent.mock.calls)).not.toContain("203.0.113.9");
  });

  it("stores a landing with its tags and no puzzle", async () => {
    await call({ kind: "landing", utmSource: "t255", utmCampaign: "test", puzzleId });
    expect(recordEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        kindKey: "landing",
        puzzleId: null,
        utmSource: "t255",
        utmCampaign: "test",
      }),
    );
  });

  it("rejects an unknown kind, a missing puzzle, a landing without a source and junk", async () => {
    for (const body of [
      { kind: "page_view" },
      { kind: "puzzle_started" },
      { kind: "landing" },
      "not json",
      { kind: "puzzle_started", puzzleId: "nope" },
    ]) {
      expect((await call(body)).status).toBe(400);
    }
    expect(recordEvent).not.toHaveBeenCalled();
  });

  it("answers 204 to a bot and stores nothing", async () => {
    const response = await call(
      { kind: "puzzle_started", puzzleId },
      { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" },
    );
    expect(response.status).toBe(204);
    expect(recordEvent).not.toHaveBeenCalled();
  });

  it("answers 404 for a puzzle that does not exist", async () => {
    recordEvent.mockResolvedValue(false);
    expect((await call({ kind: "puzzle_started", puzzleId })).status).toBe(404);
  });

  it("stores a puzzle event under the id it was sent with", async () => {
    const id = "1c9a1d57-3b0a-4f43-9d1e-6a2a2c1f9a11";
    await call({ kind: "puzzle_solved", puzzleId, id });
    expect(recordEvent).toHaveBeenCalledWith(expect.objectContaining({ id }));
  });

  it("takes a solve behind a burst of revealed cells", async () => {
    let hits = 0;
    takeRateLimit.mockImplementation(async (_: string, { max }: { max: number }) => ++hits <= max);
    const burst = [...Array<string>(30).fill("hint_used"), "puzzle_solved"];
    const statuses = [];
    for (const kind of burst) statuses.push((await call({ kind, puzzleId })).status);
    expect(statuses).toEqual(burst.map(() => 204));
  });

  it("answers 429 over the limit and stores nothing", async () => {
    takeRateLimit.mockResolvedValue(false);
    expect((await call({ kind: "puzzle_started", puzzleId })).status).toBe(429);
    expect(recordEvent).not.toHaveBeenCalled();
  });
});

describe("POST /api/events, the installed app (T309)", () => {
  it("stores whether the event came from the installed app, false when the body does not say", async () => {
    await call({ kind: "puzzle_started", puzzleId, standalone: true });
    await call({ kind: "puzzle_started", puzzleId });
    expect(recordEvent.mock.calls.map(([event]) => event.standalone)).toEqual([true, false]);
  });

  it("takes the four app kinds with their visitor and no puzzle, and a prompt's with neither", async () => {
    const visitorId = "0b0f1f4e-9d0f-4c52-8a6f-6c2f1e0b7a11";
    for (const kind of ["install_offered", "install_prompted", "installed", "app_opened"]) {
      expect((await call({ kind, puzzleId, visitorId })).status).toBe(204);
      expect(recordEvent).toHaveBeenLastCalledWith(
        expect.objectContaining({ kindKey: kind, puzzleId: null, visitorId }),
      );
    }
    await call({ kind: "prompt_solves_shown", puzzleId, visitorId });
    expect(recordEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({ kindKey: "prompt_solves_shown", puzzleId: null, visitorId: null }),
    );
  });

  it("fits a start, a solve, an offer, a prompt and an install in the limiter's window", async () => {
    let taken = 0;
    takeRateLimit.mockImplementation(async (_, { max }: { max: number }) => ++taken <= max);
    for (const body of [
      { kind: "puzzle_started", puzzleId },
      { kind: "puzzle_solved", puzzleId },
      { kind: "install_offered" },
      { kind: "install_prompted" },
      { kind: "installed" },
    ]) {
      expect((await call(body)).status).toBe(204);
    }
  });

  it("carries the display mode on a journey's rows", async () => {
    await call({
      kind: "journey",
      visitorId: "0b0f1f4e-9d0f-4c52-8a6f-6c2f1e0b7a11",
      standalone: true,
      steps: [{ path: "/about", at: Date.now() }],
    });
    expect(recordJourney.mock.calls[0][2]).toMatchObject({ standalone: true });
  });
});

describe("POST /api/events, a journey batch", () => {
  const visitorId = "0b0f1f4e-9d0f-4c52-8a6f-6c2f1e0b7a11";
  const at = Date.now() - 1000;

  it("stores an entry and its page steps in one write", async () => {
    const response = await call({
      kind: "journey",
      visitorId,
      entry: { path: "/", at: at - 3, referrerHost: "example.org" },
      steps: [
        { path: "/puzzles", at: at - 2 },
        { path: "/about", at: at - 1 },
      ],
    });
    expect(response.status).toBe(204);
    expect(recordJourney).toHaveBeenCalledTimes(1);
    const [id, rows] = recordJourney.mock.calls[0];
    expect(id).toBe(visitorId);
    expect(rows.map((row: { kindKey: string; path: string }) => [row.kindKey, row.path])).toEqual([
      ["entry", "/"],
      ["page_step", "/puzzles"],
      ["page_step", "/about"],
    ]);
  });

  it("leaves out an excluded path and rejects a path with a query, storing neither", async () => {
    await call({
      kind: "journey",
      visitorId,
      steps: [
        { path: "/admin", at },
        { path: "/puzzles", at },
      ],
    });
    expect(recordJourney.mock.calls[0][1].map((row: { path: string }) => row.path)).toEqual(["/puzzles"]);
    recordJourney.mockClear();
    const response = await call({
      kind: "journey",
      visitorId,
      steps: [
        { path: "/admin", at },
        { path: "/puzzles?q=1", at },
      ],
    });
    expect(response.status).toBe(400);
    expect(recordJourney).not.toHaveBeenCalled();
  });

  it("needs a visitor, takes at most 30 steps and counts once against the limit", async () => {
    const steps = (n: number) => Array.from({ length: n }, () => ({ path: "/about", at }));
    expect((await call({ kind: "journey", steps: steps(1) })).status).toBe(400);
    expect((await call({ kind: "journey", visitorId, steps: steps(31) })).status).toBe(400);
    takeRateLimit.mockClear();
    expect((await call({ kind: "journey", visitorId, steps: steps(30) })).status).toBe(204);
    expect(takeRateLimit).toHaveBeenCalledTimes(1);
  });

  it("answers 404 for a visitor with no row", async () => {
    recordJourney.mockResolvedValue(false);
    expect((await call({ kind: "journey", visitorId, steps: [{ path: "/about", at }] })).status).toBe(404);
  });

  it("keeps the small cap for any other event", async () => {
    const response = await call({ kind: "puzzle_started", puzzleId, padding: "x".repeat(3000) });
    expect(response.status).toBe(400);
  });
});
