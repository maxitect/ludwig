import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPlayTracker } from "./play-tracker";

const puzzleId = "6f1d1b64-4a7c-4a53-9c0e-0d0b6a5a1f10";

/** The server's side of the wire: what reached `/api/events`, and how it answers. */
let received: string[];
let online: boolean;
let status: number;
const listeners = new Map<string, () => void>();

const take = (json: string) => {
  if (status === 204) received.push((JSON.parse(json) as { kind: string }).kind);
};

/** A browser on the production site. Offline, a beacon still says it was queued, and is dropped. */
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  [received, online, status] = [[], true, 204];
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
  it("sends a start lost offline again ahead of the solve", async () => {
    const { tracker, fire } = await solvePage();
    online = false;
    await fire(tracker.edit());
    online = true;
    await fire(tracker.solve());
    expect(received.toSorted()).toEqual(["puzzle_solved", "puzzle_started"]);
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
});
