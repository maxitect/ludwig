import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it, vi } from "vitest";

const init = vi.hoisted(() => vi.fn());
vi.mock("@sentry/nextjs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@sentry/nextjs")>()),
  init,
}));

const { isStreamAbandoned, scrubEvent, sentryOptions } = await import("./options");
const { startSentry } = await import("./server");

describe("scrubEvent", () => {
  it("removes the text and reply address of a failed feedback insert", () => {
    const scrubbed = scrubEvent({
      type: undefined,
      request: { method: "POST", url: "https://ludwigpuzzles.com/feedback", data: { body: "made-up note" } },
      exception: {
        values: [
          {
            type: "Error",
            value: 'Failed query: insert into "feedback"\nparams: idea,made-up note,reader@example.com',
          },
        ],
      },
    });
    const sent = JSON.stringify(scrubbed);
    expect(sent).not.toContain("made-up note");
    expect(sent).not.toContain("reader@example.com");
  });

  it("removes an email address and an answer, keeping what says what broke", () => {
    const event: ErrorEvent = {
      type: undefined,
      message: "no digest for solver@example.com",
      user: { email: "solver@example.com" },
      server_name: "host",
      extra: { answer: "TOWER" },
      breadcrumbs: [{ message: "typed TOWER" }],
      request: {
        method: "POST",
        url: "https://ludwigpuzzles.com/puzzles/anagram/one?guess=TOWER",
        data: { answer: "TOWER" },
        cookies: { session: "secret" },
        headers: { cookie: "session=secret" },
        query_string: "guess=TOWER",
      },
      contexts: { nextjs: { request_path: "/x?guess=TOWER" }, form: { answer: "TOWER" } },
      exception: {
        values: [
          {
            type: "Error",
            value: "Failed query: insert into attempts\nparams: solver@example.com,TOWER",
            stacktrace: { frames: [{ function: "check", vars: { answer: "TOWER" } }] },
          },
        ],
      },
    };
    const scrubbed = scrubEvent(event);
    const sent = JSON.stringify(scrubbed);
    expect(sent).not.toContain("solver@example.com");
    expect(sent).not.toContain("TOWER");
    expect(sent).not.toContain("secret");
    expect(scrubbed.request).toEqual({
      method: "POST",
      url: "https://ludwigpuzzles.com/puzzles/anagram/one",
    });
    expect(scrubbed.exception?.values?.[0].value).toBe(
      "Failed query: insert into attempts\nparams: [redacted]",
    );
    expect(scrubbed.exception?.values?.[0].stacktrace?.frames?.[0].function).toBe("check");
  });
});

describe("stream abandoned filter", () => {
  const reactClientFrame = {
    filename:
      "node_modules/.pnpm/next@16.5.1/node_modules/next/dist/compiled/react-server-dom-turbopack/cjs/react-server-dom-turbopack-client.browser.production.js",
    function: "progress",
  };
  const streamClosed: ErrorEvent = {
    type: undefined,
    request: { url: "https://ludwigpuzzles.com/admin" },
    exception: {
      values: [
        {
          type: "Error",
          value: "Connection closed.",
          mechanism: { type: "generic", handled: true },
          stacktrace: { frames: [reactClientFrame] },
        },
      ],
    },
  };

  it("drops the LUDWIG-3 event and nothing else", () => {
    const send = sentryOptions.beforeSend;
    expect(send(streamClosed)).toBeNull();
    const server: ErrorEvent = {
      ...streamClosed,
      exception: {
        values: [
          {
            type: "Error",
            value: "Connection closed.",
            stacktrace: { frames: [{ filename: "node_modules/pg/lib/client.js", function: "end" }] },
          },
        ],
      },
    };
    expect(isStreamAbandoned(server)).toBe(false);
    expect(send(server)).not.toBeNull();
    const other: ErrorEvent = {
      ...streamClosed,
      exception: {
        values: [{ type: "TypeError", value: "x is undefined", stacktrace: { frames: [reactClientFrame] } }],
      },
    };
    expect(send(other)).not.toBeNull();
    const reworded: ErrorEvent = {
      ...streamClosed,
      exception: {
        values: [{ type: "Error", value: "Connection closed by peer", stacktrace: { frames: [reactClientFrame] } }],
      },
    };
    expect(send(reworded)).not.toBeNull();
  });
});

describe("startSentry", () => {
  it("does nothing without a DSN", () => {
    startSentry(undefined);
    expect(init).not.toHaveBeenCalled();
  });

  it("starts errors only with a DSN", () => {
    startSentry("https://key@o1.ingest.de.sentry.io/1");
    expect(init).toHaveBeenCalledTimes(1);
    const options = init.mock.calls[0][0];
    expect(options).toMatchObject({
      defaultIntegrations: false,
      beforeSend: sentryOptions.beforeSend,
      dataCollection: { userInfo: false, cookies: false, httpBodies: [] },
    });
    expect(options.tracesSampleRate).toBeUndefined();
  });
});
