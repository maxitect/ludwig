import type { ErrorEvent } from "@sentry/nextjs";
import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

const init = vi.hoisted(() => vi.fn());
vi.mock("@sentry/nextjs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@sentry/nextjs")>()),
  init,
}));

const { beforeSend, scrubEvent, sentryOptions } = await import("./options");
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

describe("beforeSend", () => {
  const event: ErrorEvent = {
    type: undefined,
    exception: { values: [{ type: "Error", value: "Failed query: select 1\nparams: reader@example.com" }] },
  };
  const failed = (query: string, code: string) =>
    new DrizzleQueryError(query, ["reader@example.com"], Object.assign(new Error("made up"), { code }));
  const fingerprintOf = (error: unknown) => beforeSend(event, { originalException: error }).fingerprint;

  it("groups every query that fails for want of the database", () => {
    expect(fingerprintOf(failed("select 1", "53000"))).toEqual(["database-unavailable"]);
    expect(fingerprintOf(failed('select * from "puzzles"', "ECONNREFUSED"))).toEqual(["database-unavailable"]);
  });

  it("leaves other failures to their own issues", () => {
    expect(fingerprintOf(failed("insert into feedback", "23505"))).toBeUndefined();
    expect(fingerprintOf(new TypeError("x"))).toBeUndefined();
    expect(beforeSend(event).fingerprint).toBeUndefined();
  });

  it("scrubs as before", () => {
    const sent = beforeSend(event, { originalException: failed("select 1", "53000") });
    expect(sent).toEqual({ ...scrubEvent(event), fingerprint: ["database-unavailable"] });
    expect(JSON.stringify(sent)).not.toContain("reader@example.com");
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
