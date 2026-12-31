import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EVENTS_MAX_RETRIES, EVENTS_RETRY_MS, NOT_COUNTED_KEY } from "@/config/analytics";
import { createPlayTracker } from "./play-tracker";

const puzzleId = "6f1d1b64-4a7c-4a53-9c0e-0d0b6a5a1f10";

/** The server's side of the wire: what reached `/api/events`, and how it answers. */
let received: string[];
let online: boolean;
let status: number;
const listeners = new Map<string, (event?: Partial<StorageEvent>) => void>();

/** Ids already stored: the server adds nothing for one sent again. */
let stored: Set<string>;
const take = (json: string) => {
  const { kind, id } = JSON.parse(json) as { kind: string; id: string };
  if (status !== 204 || stored.has(id)) return;
  stored.add(id);
  received.push(kind);
};

/** A browser on the production site. Offline, a beacon still says it was queued, and is dropped. */
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  [received, stored, online, status] = [[], new Set(), true, 204];
  listeners.clear();
  const sentBlobs = async (blob: Blob) => take(await blob.text());
  vi.stubGlobal("document", {
    cookie: "",
    documentElement: { dataset: { analytics: "on" } },
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("addEventListener", (type: string, listener: () => void) => listeners.set(type, listener));
  vi.stubGlobal("removeEventListener", () => {});
  vi.stubGlobal("navigator", {
    get onLine() {
      return online;
    },
    sendBeacon: (_: string, blob: Blob) => {
      if (online) void sentBlobs(blob);
      return true;
    },
  });
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    if (!online) throw new TypeError("Failed to fetch");
    take(init.body as string);
    return { status };
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function stubStorage() {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  });
  vi.stubGlobal("sessionStorage", { removeItem: () => {} });
}

async function solvePage() {
  const client = await import("./analytics-client");
  const tracker = createPlayTracker({ underway: false, solved: false });
  const fire = async (kinds: ReturnType<typeof tracker.edit>) => {
    kinds.forEach((kind) => client.trackEvent({ kind, puzzleId }));
    await vi.advanceTimersByTimeAsync(0);
  };
  return { client, tracker, fire };
}

describe("a play event the server did not take", () => {
  it("sends a start lost offline again after the solve goes through", async () => {
    const { tracker, fire } = await solvePage();
    online = false;
    await fire(tracker.edit());
    online = true;
    await fire(tracker.solve());
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    expect(received.toSorted()).toEqual(["puzzle_solved", "puzzle_started"]);
  });

  it("stops trying while the server keeps failing, and sends what is held once an event gets through", async () => {
    const { fire } = await solvePage();
    const fetching = vi.spyOn(globalThis, "fetch");
    status = 503;
    await fire(["puzzle_started"]);
    await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
    expect(fetching).toHaveBeenCalledTimes(1 + EVENTS_MAX_RETRIES);
    await fire(["puzzle_started"]);
    expect(fetching).toHaveBeenCalledTimes(2 + EVENTS_MAX_RETRIES);
    status = 204;
    await fire(["puzzle_solved"]);
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    expect(received).toEqual(["puzzle_solved", "puzzle_started", "puzzle_started"]);
  });

  it("cuts a long wait short once an event gets through", async () => {
    const { fire } = await solvePage();
    status = 503;
    await fire(["puzzle_started"]);
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS * 7);
    status = 204;
    await fire(["puzzle_solved"]);
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    expect(received).toEqual(["puzzle_solved", "puzzle_started"]);
  });

  it("does not send everything held again with each new event", async () => {
    const { fire } = await solvePage();
    const fetching = vi.spyOn(globalThis, "fetch");
    status = 429;
    for (let i = 0; i < 20; i++) await fire(["puzzle_started"]);
    expect(fetching).toHaveBeenCalledTimes(20);
  });

  it.each([
    ["accepted after it", "undecided", "granted"],
    ["rejected before it and accepted after", "rejected", "granted"],
    ["withdrawn after it", "granted", "rejected"],
  ] as const)("keeps a held event anonymous when the cookie is %s", async (_, before, after) => {
    const { fire } = await solvePage();
    const consent = await import("./consent");
    vi.spyOn(consent, "readVisitorId").mockReturnValue(puzzleId);
    const choice = vi.spyOn(consent, "readConsent").mockReturnValue(before);
    const fetching = vi.spyOn(globalThis, "fetch");
    status = 503;
    await fire(["puzzle_started"]);
    choice.mockReturnValue(after);
    status = 204;
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    expect(received).toEqual(["puzzle_started"]);
    expect(fetching.mock.lastCall![1]!.body).not.toContain("visitorId");
  });

  it.each([429, 503])("sends a start answered %i again, once", async (refused) => {
    const { tracker, fire } = await solvePage();
    status = refused;
    await fire(tracker.edit());
    status = 204;
    await vi.advanceTimersByTimeAsync(60_000);
    await fire(tracker.solve());
    expect(received).toEqual(["puzzle_started", "puzzle_solved"]);
  });

  it("stores once an event whose answer was lost, and sent again under the same id", async () => {
    const { tracker, fire } = await solvePage();
    const sent: string[] = [];
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      sent.push((JSON.parse(init.body as string) as { id: string }).id);
      take(init.body as string);
      if (sent.length === 1) throw new TypeError("Failed to fetch");
      return { status };
    });
    await fire(tracker.edit());
    await vi.advanceTimersByTimeAsync(60_000);
    expect(sent).toHaveLength(2);
    expect(sent[0]).toEqual(expect.any(String));
    expect(sent[1]).toBe(sent[0]);
    expect(received).toEqual(["puzzle_started"]);
  });

  it.each([
    ["in this tab", false],
    ["and back on before the retry", true],
  ])("drops a held event once the browser is switched off %s", async (_, backOn) => {
    const { client, fire } = await solvePage();
    stubStorage();
    status = 503;
    await fire(["puzzle_started"]);
    client.setBrowserCounted(false);
    if (backOn) client.setBrowserCounted(true);
    status = 204;
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    await fire(["puzzle_solved"]);
    expect(received).toEqual(backOn ? ["puzzle_solved"] : []);
  });

  it("does not hold an event that was on its way when the browser was switched off", async () => {
    const { client, fire } = await solvePage();
    stubStorage();
    let fail = () => {};
    vi.spyOn(globalThis, "fetch").mockImplementationOnce(
      () => new Promise((_, reject) => (fail = () => reject(new TypeError("Failed to fetch")))),
    );
    await fire(["puzzle_started"]);
    client.setBrowserCounted(false);
    fail();
    await vi.advanceTimersByTimeAsync(0);
    client.setBrowserCounted(true);
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    expect(received).toEqual([]);
  });

  it("drops a held event when another tab switched the browser off", async () => {
    const { client, fire } = await solvePage();
    client.flushOnLeave();
    status = 503;
    await fire(["puzzle_started"]);
    vi.stubGlobal("localStorage", { getItem: () => "2026-03-09T10:00:00.000Z" });
    status = 204;
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    listeners.get("pagehide")!();
    await vi.advanceTimersByTimeAsync(0);
    expect(received).toEqual([]);
  });

  it("drops a held event when another tab switched the browser off and back on", async () => {
    const { client, fire } = await solvePage();
    stubStorage();
    client.flushOnLeave();
    status = 503;
    await fire(["puzzle_started"]);
    listeners.get("storage")!({ key: NOT_COUNTED_KEY, newValue: "2026-03-09T10:00:00.000Z" });
    listeners.get("storage")!({ key: NOT_COUNTED_KEY, newValue: null });
    status = 204;
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    expect(received).toEqual([]);
  });

  it("does not send again what the server refused for good", async () => {
    const { tracker, fire } = await solvePage();
    status = 404;
    await fire(tracker.edit());
    status = 204;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(received).toEqual([]);
  });

  it("sends what is held on reconnecting", async () => {
    const { client, tracker, fire } = await solvePage();
    client.flushOnLeave();
    online = false;
    await fire(tracker.edit());
    online = true;
    listeners.get("online")!();
    await vi.advanceTimersByTimeAsync(0);
    expect(received).toEqual(["puzzle_started"]);
  });

  it("keeps what is held when the page is left offline, and beacons it when left online", async () => {
    const { client, tracker, fire } = await solvePage();
    client.flushOnLeave();
    online = false;
    await fire(tracker.edit());
    listeners.get("pagehide")!();
    expect(received).toEqual([]);
    online = true;
    listeners.get("pagehide")!();
    await vi.waitFor(() => expect(received).toEqual(["puzzle_started"]));
  });

  it("still holds an event whose beacon was refused as the tab was hidden", async () => {
    const { client, tracker, fire } = await solvePage();
    client.flushOnLeave();
    status = 503;
    await fire(tracker.edit());
    listeners.get("pagehide")!();
    await vi.advanceTimersByTimeAsync(0);
    status = 204;
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    expect(received).toEqual(["puzzle_started"]);
  });
});
